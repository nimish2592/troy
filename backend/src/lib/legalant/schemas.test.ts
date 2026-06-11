import { describe, expect, it } from "vitest";
import {
    parseWorkflowRequest,
    validateLegalAntResponse,
    assertValidWorkflow,
} from "./schemas";
import { LegalAntError } from "./errors";

describe("LegalAnt schemas", () => {
    it("parses a valid workflow request", () => {
        const request = parseWorkflowRequest({
            matter_id: "matter-1",
            document_ids: ["doc-a", "doc-b"],
            user_query: "Review indemnity clause",
            jurisdiction: "India",
        });
        expect(request.matter_id).toBe("matter-1");
        expect(request.document_ids).toEqual(["doc-a", "doc-b"]);
        expect(request.jurisdiction).toBe("India");
    });

    it("rejects missing matter_id", () => {
        expect(() =>
            parseWorkflowRequest({ user_query: "hello" }),
        ).toThrowError(LegalAntError);
    });

    it("defaults jurisdiction to India", () => {
        const request = parseWorkflowRequest({
            matter_id: "matter-1",
            document_ids: [],
            user_query: "",
        });
        expect(request.jurisdiction).toBe("India");
    });

    it("validates response shape", () => {
        const response = validateLegalAntResponse(
            {
                matter_id: "matter-1",
                workflow: "contract_review",
                summary: "Two issues found.",
                findings: [
                    {
                        severity: "high",
                        issue: "Broad indemnity",
                        why_it_matters: "Exposure is uncapped",
                        suggested_change: "Cap indemnity",
                        citation: "Indian Contract Act, 1872",
                        confidence: 0.9,
                    },
                ],
                red_flags: ["Uncapped liability"],
                next_actions: ["Negotiate cap"],
                source_docs: [
                    { document_id: "doc-1", filename: "msa.docx" },
                ],
                model_used: "gemini-3-flash-preview",
            },
            { matter_id: "matter-1", workflow: "contract_review" },
        );

        expect(response.findings).toHaveLength(1);
        expect(response.red_flags[0]).toBe("Uncapped liability");
    });

    it("rejects invalid workflow in response", () => {
        expect(() =>
            validateLegalAntResponse(
                {
                    matter_id: "matter-1",
                    workflow: "unknown",
                    summary: "x",
                    findings: [],
                },
                { matter_id: "matter-1", workflow: "contract_review" },
            ),
        ).toThrowError(LegalAntError);
    });

    it("asserts supported workflows", () => {
        expect(assertValidWorkflow("dd")).toBe("dd");
        expect(() => assertValidWorkflow("not_real")).toThrowError(
            LegalAntError,
        );
    });
});
