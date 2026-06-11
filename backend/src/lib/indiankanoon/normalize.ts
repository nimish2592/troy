import type {
    Category,
    Citation,
    DocumentFragment,
    DocumentFragmentResponse,
    DocumentMetadata,
    DocumentResponse,
    RawCategoryFacet,
    RawCitation,
    RawDocumentFragmentResponse,
    RawDocumentMetadata,
    RawDocumentResponse,
    RawSearchDoc,
    RawSearchResponse,
    SearchResponse,
    SearchResult,
    SearchOptions,
} from "../../types/indiankanoon";

const INDIAN_KANOON_WEB_BASE = "https://indiankanoon.org";

function asString(value: unknown): string | null {
    return typeof value === "string" && value.trim() ? value.trim() : null;
}

function asNumber(value: unknown): number | null {
    if (typeof value === "number" && Number.isFinite(value)) return value;
    if (typeof value === "string" && value.trim()) {
        const parsed = Number.parseInt(value, 10);
        return Number.isFinite(parsed) ? parsed : null;
    }
    return null;
}

function parseDocId(value: unknown): number | null {
    const num = asNumber(value);
    return num !== null && num > 0 ? num : null;
}

export function normalizeCitation(raw: RawCitation): Citation {
    return {
        id: parseDocId(raw.tid),
        title: asString(raw.title),
        citation: asString(raw.citation),
    };
}

function normalizeSearchDoc(raw: RawSearchDoc): SearchResult | null {
    const id = parseDocId(raw.tid);
    if (!id) return null;
    const title = asString(raw.title) ?? "Untitled document";
    const citations = Array.isArray(raw.citeList)
        ? raw.citeList.map(normalizeCitation)
        : [];
    return {
        id,
        title,
        headline: asString(raw.headline),
        court: asString(raw.docsource),
        publishDate:
            asString(raw.publishdate) ?? asString(raw.publishDate),
        citations,
        docSize: asNumber(raw.docsize),
    };
}

function normalizeCategories(
    raw: RawSearchResponse["categories"],
): Category[] {
    if (!Array.isArray(raw)) return [];
    return raw.flatMap((entry) => {
        if (!Array.isArray(entry) || entry.length < 2) return [];
        const label = asString(entry[0]) ?? "Category";
        const facetsRaw = entry[1];
        if (!Array.isArray(facetsRaw)) return [];
        const facets = facetsRaw.flatMap((facet: RawCategoryFacet) => {
            const query = asString(facet.formInput);
            const facetLabel = asString(facet.value);
            if (!query || !facetLabel) return [];
            return [{ query, label: facetLabel }];
        });
        return facets.length ? [{ label, facets }] : [];
    });
}

export function normalizeSearchResponse(
    raw: RawSearchResponse,
    options: SearchOptions,
): SearchResponse {
    const results = (raw.docs ?? [])
        .map(normalizeSearchDoc)
        .filter((item): item is SearchResult => item !== null);
    return {
        found: asNumber(raw.found) ?? results.length,
        results,
        categories: normalizeCategories(raw.categories),
        query: options.formInput,
        page: options.pagenum ?? 0,
    };
}

export function normalizeDocumentResponse(
    raw: RawDocumentResponse,
    docId: number,
): DocumentResponse {
    const title = asString(raw.title) ?? "Untitled document";
    const citations = Array.isArray(raw.citeList)
        ? raw.citeList.map(normalizeCitation)
        : [];
    const citedBy = Array.isArray(raw.citedbyList)
        ? raw.citedbyList.map(normalizeCitation)
        : [];
    return {
        id: parseDocId(raw.tid) ?? docId,
        title,
        html: asString(raw.doc) ?? "",
        court: asString(raw.docsource),
        citations,
        citedBy,
        url: `${INDIAN_KANOON_WEB_BASE}/doc/${docId}/`,
    };
}

export function normalizeDocumentMetadata(
    raw: RawDocumentMetadata,
    docId: number,
): DocumentMetadata {
    return {
        id: parseDocId(raw.tid) ?? docId,
        title: asString(raw.title) ?? "Untitled document",
        court: asString(raw.docsource),
        publishDate:
            asString(raw.publishdate) ?? asString(raw.publishDate),
        author: asString(raw.author),
        bench: asString(raw.bench),
        docSize: asNumber(raw.docsize),
        url: `${INDIAN_KANOON_WEB_BASE}/doc/${docId}/`,
    };
}

export function normalizeDocumentFragments(
    raw: RawDocumentFragmentResponse,
    docId: number,
    query: string,
): DocumentFragmentResponse {
    const fragments: DocumentFragment[] = [];
    if (Array.isArray(raw.fragments)) {
        for (const item of raw.fragments) {
            const text = asString(item.text) ?? asString(item.headline);
            if (text) {
                fragments.push({
                    text,
                    headline: asString(item.headline),
                });
            }
        }
    }
    const headline = asString(raw.headline);
    if (!fragments.length && headline) {
        fragments.push({ text: headline, headline });
    }
    return {
        id: parseDocId(raw.tid) ?? docId,
        title: asString(raw.title) ?? "Untitled document",
        query,
        headline,
        fragments,
        documentUrl: `${INDIAN_KANOON_WEB_BASE}/doc/${docId}/`,
    };
}

export function sanitizeSearchInput(value: string, maxLen = 500): string {
    return value
        .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
        .trim()
        .slice(0, maxLen);
}

export function parseDocIdParam(value: string): number {
    const trimmed = value.trim();
    if (!/^\d+$/.test(trimmed)) {
        throw new Error("Document id must be a positive integer");
    }
    const parsed = Number.parseInt(trimmed, 10);
    if (!Number.isFinite(parsed) || parsed <= 0) {
        throw new Error("Document id must be a positive integer");
    }
    return parsed;
}

export function buildSearchFormInput(
    query: string,
    filters: Omit<SearchOptions, "formInput" | "pagenum"> = {},
): string {
    let formInput = sanitizeSearchInput(query);
    const appendFilter = (key: string, raw: string | undefined) => {
        const value = raw ? sanitizeSearchInput(raw, 200) : "";
        if (value) formInput += ` ${key}: ${value}`;
    };
    appendFilter("doctypes", filters.doctypes);
    appendFilter("fromdate", filters.fromdate);
    appendFilter("todate", filters.todate);
    appendFilter("title", filters.title);
    appendFilter("cite", filters.cite);
    appendFilter("author", filters.author);
    appendFilter("bench", filters.bench);
    return formInput.trim();
}
