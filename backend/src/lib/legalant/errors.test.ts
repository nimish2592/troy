import { describe, expect, it } from "vitest";
import { WORKFLOW_ENDPOINT_MAP, LegalAntError } from "./errors";

describe("LegalAnt API mapping", () => {
    it("maps endpoint keys to workflows", () => {
        expect(WORKFLOW_ENDPOINT_MAP.review).toBe("contract_review");
        expect(WORKFLOW_ENDPOINT_MAP.research).toBe("legal_research");
        expect(WORKFLOW_ENDPOINT_MAP.translate).toBe("translation");
        expect(WORKFLOW_ENDPOINT_MAP.mca).toBe("mca");
    });

    it("serializes stable error payloads with matter context", () => {
        const err = new LegalAntError({
            code: "DOCUMENT_NOT_FOUND",
            message: "Document not found: doc-1",
            matter_id: "matter-99",
        });
        expect(err.toJSON()).toEqual({
            code: "DOCUMENT_NOT_FOUND",
            detail: "Document not found: doc-1",
            matter_id: "matter-99",
        });
        expect(err.status).toBe(404);
    });
});
