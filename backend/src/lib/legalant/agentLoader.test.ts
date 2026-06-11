import { describe, expect, it } from "vitest";
import {
    loadLegalAntAgentBundle,
    resolveLegalAntRepoRoot,
    WORKFLOW_AGENT_MAP,
} from "./agentLoader";

describe("LegalAnt agent loader", () => {
    it("finds the in-repo legalant assets directory", () => {
        const root = resolveLegalAntRepoRoot();
        expect(root).toBeTruthy();
        expect(root).toMatch(/legalant$/);
    });

    it("loads document-review-agent for contract_review", () => {
        const bundle = loadLegalAntAgentBundle("contract_review");
        expect(bundle.agent_id).toBe("document-review-agent");
        expect(bundle.source).toBe("legalant-repo");
        expect(bundle.agent_prompt).toContain("Document Review Agent");
        expect(bundle.skills_prompt).toContain("Universal Standards");
    });

    it("maps all workflows to LegalAnt agents", () => {
        for (const workflow of Object.keys(WORKFLOW_AGENT_MAP)) {
            const bundle = loadLegalAntAgentBundle(
                workflow as keyof typeof WORKFLOW_AGENT_MAP,
            );
            expect(bundle.agent_id.length).toBeGreaterThan(0);
        }
    });
});
