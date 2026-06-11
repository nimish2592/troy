import { describe, expect, it } from "vitest";
import {
    IndianKanoonAuthError,
    IndianKanoonRateLimitError,
    mapIndianKanoonHttpError,
} from "./errors";

describe("indiankanoon errors", () => {
    it("maps 401/403 to auth errors", () => {
        const err = mapIndianKanoonHttpError(403, "forbidden");
        expect(err).toBeInstanceOf(IndianKanoonAuthError);
        expect(err.safeMessage).toMatch(/authentication/i);
    });

    it("maps 429 to rate limit errors", () => {
        const err = mapIndianKanoonHttpError(429, "retry after 30 seconds");
        expect(err).toBeInstanceOf(IndianKanoonRateLimitError);
    });

    it("maps 404 to safe not found message", () => {
        const err = mapIndianKanoonHttpError(404, "missing");
        expect(err.status).toBe(404);
        expect(err.safeMessage).toMatch(/not found/i);
    });
});
