import { describe, expect, it } from "vitest";
import {
    buildSearchFormInput,
    normalizeSearchResponse,
    parseDocIdParam,
    sanitizeSearchInput,
} from "./normalize";

describe("indiankanoon normalize", () => {
    it("sanitizes control characters and trims", () => {
        expect(sanitizeSearchInput("  hello\u0000world  ")).toBe("helloworld");
    });

    it("builds formInput with doctypes filter", () => {
        expect(
            buildSearchFormInput("motor accident", { doctypes: "supremecourt" }),
        ).toBe("motor accident doctypes: supremecourt");
    });

    it("normalizes search docs", () => {
        const normalized = normalizeSearchResponse(
            {
                found: 2,
                docs: [
                    {
                        tid: 123,
                        title: "Test Case",
                        headline: "snippet",
                        docsource: "Supreme Court",
                        docsize: 1200,
                    },
                ],
            },
            { formInput: "test", pagenum: 0 },
        );
        expect(normalized.results).toHaveLength(1);
        expect(normalized.results[0]).toMatchObject({
            id: 123,
            title: "Test Case",
            court: "Supreme Court",
            docSize: 1200,
        });
    });

    it("validates document ids", () => {
        expect(parseDocIdParam("12345")).toBe(12345);
        expect(() => parseDocIdParam("abc")).toThrow(/integer/i);
    });
});
