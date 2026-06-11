import { Router, type NextFunction, type Request, type Response } from "express";
import { requireAuth } from "../middleware/auth";
import { safeErrorLog } from "../lib/safeError";
import {
    getDocument,
    getDocumentFragment,
    getDocumentMetadata,
    searchCases,
} from "../lib/indiankanoon";
import {
    IndianKanoonApiError,
    isIndianKanoonError,
} from "../lib/indiankanoon/errors";
import {
    buildSearchFormInput,
    parseDocIdParam,
    sanitizeSearchInput,
} from "../lib/indiankanoon/normalize";
import type { SearchOptions } from "../types/indiankanoon";

export const legalRouter = Router();

legalRouter.use(requireAuth);

type AsyncRoute = (req: Request, res: Response) => Promise<void>;

function asyncRoute(handler: AsyncRoute) {
    return (req: Request, res: Response, next: NextFunction) => {
        void handler(req, res).catch(next);
    };
}

function handleIndianKanoonError(res: Response, err: unknown): void {
    if (isIndianKanoonError(err)) {
        res.status(err.status).json(err.toJSON());
        return;
    }
    if (err instanceof Error && err.message.includes("Document id")) {
        res.status(400).json({ detail: err.message });
        return;
    }
    console.error("[legal] unexpected error", safeErrorLog(err));
    res.status(500).json({
        detail: "Unable to process the legal search request.",
    });
}

function asOptionalString(value: unknown, maxLen = 200): string | undefined {
    if (typeof value !== "string") return undefined;
    const trimmed = sanitizeSearchInput(value, maxLen);
    return trimmed || undefined;
}

function asOptionalInt(
    value: unknown,
    { min = 0, max = 1000 }: { min?: number; max?: number } = {},
): number | undefined {
    if (value === undefined || value === null || value === "") return undefined;
    const parsed =
        typeof value === "number"
            ? value
            : typeof value === "string"
              ? Number.parseInt(value, 10)
              : NaN;
    if (!Number.isFinite(parsed) || parsed < min || parsed > max) {
        return undefined;
    }
    return Math.floor(parsed);
}

function parseSearchBody(body: unknown): SearchOptions {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        throw new IndianKanoonApiError({
            status: 400,
            message: "Invalid request body",
            safeMessage: "Invalid search request.",
        });
    }
    const record = body as Record<string, unknown>;
    const query =
        asOptionalString(record.query, 500) ??
        asOptionalString(record.formInput, 500);
    if (!query) {
        throw new IndianKanoonApiError({
            status: 400,
            message: "query is required",
            safeMessage: "Enter a search query.",
        });
    }

    const filters = {
        doctypes: asOptionalString(record.doctypes),
        fromdate: asOptionalString(record.fromdate, 20),
        todate: asOptionalString(record.todate, 20),
        title: asOptionalString(record.title),
        cite: asOptionalString(record.cite),
        author: asOptionalString(record.author),
        bench: asOptionalString(record.bench),
        maxpages: asOptionalInt(record.maxpages, { min: 1, max: 50 }),
        maxcites: asOptionalInt(record.maxcites, { min: 1, max: 50 }),
    };

    return {
        formInput: buildSearchFormInput(query, filters),
        pagenum: asOptionalInt(record.pagenum, { min: 0, max: 999 }) ?? 0,
        maxpages: filters.maxpages,
        maxcites: filters.maxcites,
    };
}

legalRouter.post(
    "/search",
    asyncRoute(async (req, res) => {
        try {
            const options = parseSearchBody(req.body);
            const response = await searchCases(options);
            res.json({ results: response.results, ...response });
        } catch (err) {
            handleIndianKanoonError(res, err);
        }
    }),
);

legalRouter.get(
    "/document/:id",
    asyncRoute(async (req, res) => {
        try {
            const docId = parseDocIdParam(req.params.id);
            const document = await getDocument(docId);
            res.json(document);
        } catch (err) {
            handleIndianKanoonError(res, err);
        }
    }),
);

legalRouter.get(
    "/document/:id/metadata",
    asyncRoute(async (req, res) => {
        try {
            const docId = parseDocIdParam(req.params.id);
            const metadata = await getDocumentMetadata(docId);
            res.json(metadata);
        } catch (err) {
            handleIndianKanoonError(res, err);
        }
    }),
);

legalRouter.get(
    "/document/:id/fragments",
    asyncRoute(async (req, res) => {
        try {
            const docId = parseDocIdParam(req.params.id);
            const q =
                asOptionalString(req.query.q, 500) ??
                asOptionalString(req.query.query, 500);
            if (!q) {
                throw new IndianKanoonApiError({
                    status: 400,
                    message: "q query parameter is required",
                    safeMessage: "Enter a search term (q) for document fragments.",
                });
            }
            const fragments = await getDocumentFragment(docId, q);
            res.json(fragments);
        } catch (err) {
            handleIndianKanoonError(res, err);
        }
    }),
);

legalRouter.use(
    (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
        handleIndianKanoonError(res, err);
    },
);
