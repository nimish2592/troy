import { describe, expect, it } from "vitest";
import { routeDeterministic } from "./router";

describe("LegalAnt router", () => {
    it("routes redline queries deterministically", () => {
        const result = routeDeterministic({
            user_query: "Compare versions and prepare a redline of the NDA",
        });
        expect(result?.workflow).toBe("redline");
        expect(result?.method).toBe("deterministic");
    });

    it("routes MCA diligence queries", () => {
        const result = routeDeterministic({
            user_query: "Run MCA diligence on the target company filings",
        });
        expect(result?.workflow).toBe("mca");
    });

    it("routes RBI/SEBI advisory queries", () => {
        const result = routeDeterministic({
            user_query: "Assess FEMA and RBI compliance for this cross-border payment",
        });
        expect(result?.workflow).toBe("advisory");
    });

    it("respects explicit workflow from metadata", () => {
        const result = routeDeterministic({
            user_query: "anything",
            workflow_metadata: { workflow: "litigation" },
        });
        expect(result?.workflow).toBe("litigation");
        expect(result?.confidence).toBe(1);
    });

    it("respects explicit workflow override", () => {
        const result = routeDeterministic({
            user_query: "contract review please",
            explicit_workflow: "arbitration",
        });
        expect(result?.workflow).toBe("arbitration");
    });

    it("returns null when query is empty and no metadata", () => {
        const result = routeDeterministic({ user_query: "" });
        expect(result).toBeNull();
    });
});
