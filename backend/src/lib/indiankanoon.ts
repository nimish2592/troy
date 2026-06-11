/**
 * Indian Kanoon API client — server-side only.
 * Token is read from INDIANKANOON_API_TOKEN and never exposed to the browser.
 */

import type {
    DocumentFragmentResponse,
    DocumentMetadata,
    DocumentResponse,
    RawDocumentFragmentResponse,
    RawDocumentMetadata,
    RawDocumentResponse,
    RawSearchResponse,
    SearchOptions,
    SearchResponse,
} from "../types/indiankanoon";
import {
    CACHE_TTL,
    cacheKey,
    getCached,
    setCached,
} from "./indiankanoon/cache";
import {
    IndianKanoonApiError,
    mapIndianKanoonHttpError,
} from "./indiankanoon/errors";
import {
    normalizeDocumentFragments,
    normalizeDocumentMetadata,
    normalizeDocumentResponse,
    normalizeSearchResponse,
    sanitizeSearchInput,
} from "./indiankanoon/normalize";

const INDIAN_KANOON_BASE = "https://api.indiankanoon.org";
const REQUEST_TIMEOUT_MS = 15_000;
const MAX_RETRIES = 2;
const RETRY_DELAY_MS = 750;

const isDev = process.env.NODE_ENV !== "production";
const devLog = (...args: Parameters<typeof console.log>) => {
    if (isDev) console.log(...args);
};

function getApiToken(): string {
    const token = process.env.INDIANKANOON_API_TOKEN?.trim();
    if (!token) {
        throw new IndianKanoonApiError({
            status: 503,
            message: "INDIANKANOON_API_TOKEN is not configured",
            safeMessage:
                "Indian Kanoon search is not configured on this server.",
        });
    }
    return token;
}

function authHeaders(): HeadersInit {
    return {
        Accept: "application/json",
        Authorization: `Token ${getApiToken()}`,
    };
}

async function sleep(ms: number): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableStatus(status: number): boolean {
    return status === 429 || status >= 500;
}

function buildUrl(path: string, params?: Record<string, string | number>): string {
    const url = new URL(
        path.startsWith("http") ? path : `${INDIAN_KANOON_BASE}${path}`,
    );
    if (params) {
        for (const [key, value] of Object.entries(params)) {
            if (value !== undefined && value !== null && String(value).length) {
                url.searchParams.set(key, String(value));
            }
        }
    }
    return url.toString();
}

async function indianKanoonFetch<T>(
    path: string,
    params?: Record<string, string | number>,
): Promise<T> {
    const url = buildUrl(path, params);
    let lastError: unknown = null;

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
        devLog("[indiankanoon] request", { url, attempt });
        try {
            const response = await fetch(url, {
                method: "GET",
                headers: authHeaders(),
                signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
            });

            devLog("[indiankanoon] response", {
                url,
                status: response.status,
            });

            if (!response.ok) {
                const body = await response.text().catch(() => "");
                const mapped = mapIndianKanoonHttpError(response.status, body);
                if (
                    isRetryableStatus(response.status) &&
                    attempt < MAX_RETRIES
                ) {
                    lastError = mapped;
                    await sleep(RETRY_DELAY_MS * (attempt + 1));
                    continue;
                }
                console.error("[indiankanoon] API error", {
                    status: response.status,
                    body: body.slice(0, 500),
                });
                throw mapped;
            }

            return (await response.json()) as T;
        } catch (err) {
            if (err instanceof IndianKanoonApiError) throw err;
            if (err instanceof Error && err.name === "TimeoutError") {
                lastError = new IndianKanoonApiError({
                    status: 504,
                    message: "Indian Kanoon request timed out",
                    safeMessage:
                        "Indian Kanoon took too long to respond. Please try again.",
                });
            } else {
                lastError = err;
            }
            if (attempt < MAX_RETRIES) {
                await sleep(RETRY_DELAY_MS * (attempt + 1));
                continue;
            }
        }
    }

    throw lastError instanceof IndianKanoonApiError
        ? lastError
        : new IndianKanoonApiError({
              status: 502,
              message:
                  lastError instanceof Error
                      ? lastError.message
                      : "Indian Kanoon request failed",
              safeMessage:
                  "Unable to reach Indian Kanoon. Please try again later.",
          });
}

function searchParamsFromOptions(
    options: SearchOptions,
): Record<string, string | number> {
    const params: Record<string, string | number> = {
        formInput: sanitizeSearchInput(options.formInput),
    };
    if (options.pagenum !== undefined) params.pagenum = options.pagenum;
    if (options.maxpages !== undefined) params.maxpages = options.maxpages;
    if (options.maxcites !== undefined) params.maxcites = options.maxcites;
    return params;
}

export async function searchCases(
    options: SearchOptions,
): Promise<SearchResponse> {
    if (!sanitizeSearchInput(options.formInput)) {
        throw new IndianKanoonApiError({
            status: 400,
            message: "Search query is required",
            safeMessage: "Enter a search query.",
        });
    }

    const cacheId = cacheKey("search", options);
    const cached = getCached<SearchResponse>(cacheId);
    if (cached) {
        devLog("[indiankanoon] search cache hit");
        return cached;
    }

    const raw = await indianKanoonFetch<RawSearchResponse>(
        "/search/",
        searchParamsFromOptions(options),
    );
    const normalized = normalizeSearchResponse(raw, options);
    setCached(cacheId, normalized, CACHE_TTL.searchMs);
    return normalized;
}

export async function getDocument(docId: number): Promise<DocumentResponse> {
    const raw = await indianKanoonFetch<RawDocumentResponse>(`/doc/${docId}/`);
    return normalizeDocumentResponse(raw, docId);
}

export async function getDocumentMetadata(
    docId: number,
): Promise<DocumentMetadata> {
    const cacheId = cacheKey("metadata", { docId });
    const cached = getCached<DocumentMetadata>(cacheId);
    if (cached) {
        devLog("[indiankanoon] metadata cache hit", { docId });
        return cached;
    }

    const raw = await indianKanoonFetch<RawDocumentMetadata>(
        `/docmeta/${docId}/`,
    );
    const normalized = normalizeDocumentMetadata(raw, docId);
    setCached(cacheId, normalized, CACHE_TTL.metadataMs);
    return normalized;
}

export async function getDocumentFragment(
    docId: number,
    query: string,
): Promise<DocumentFragmentResponse> {
    const sanitizedQuery = sanitizeSearchInput(query);
    if (!sanitizedQuery) {
        throw new IndianKanoonApiError({
            status: 400,
            message: "Fragment query is required",
            safeMessage: "Enter a search term to find matching fragments.",
        });
    }

    const raw = await indianKanoonFetch<RawDocumentFragmentResponse>(
        `/docfragment/${docId}/`,
        { formInput: sanitizedQuery },
    );
    return normalizeDocumentFragments(raw, docId, sanitizedQuery);
}

export async function getCourtCopy(docId: number): Promise<DocumentResponse> {
    const raw = await indianKanoonFetch<RawDocumentResponse>(
        `/origdoc/${docId}/`,
    );
    return normalizeDocumentResponse(raw, docId);
}

export function isIndianKanoonConfigured(): boolean {
    return !!process.env.INDIANKANOON_API_TOKEN?.trim();
}
