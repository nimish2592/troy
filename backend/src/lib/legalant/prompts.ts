import type { LegalAntWorkflow } from "./types";
import {
    loadLegalAntAgentBundle,
    type LegalAntAgentBundle,
} from "./agentLoader";

const WORKFLOW_GUIDANCE: Record<LegalAntWorkflow, string> = {
    contract_review: `Analyze the contract under Indian law. Focus on indemnity, limitation of liability, termination, governing law, dispute resolution, IP, confidentiality, non-compete, force majeure, and stamp duty implications.`,
    legal_research: `Conduct Indian legal research. Identify applicable statutes, rules, and leading precedents. Prefer Indian Kanoon-style citations where possible.`,
    redline: `Perform redline analysis comparing proposed language against Indian market standards. Highlight risky clauses and suggest precise alternative wording.`,
    dd: `Perform due diligence review. Flag material legal, compliance, and contractual risks relevant to an Indian transaction.`,
    mca: `Perform MCA-style corporate diligence. Review corporate structure, filings, directors, charges, and Companies Act compliance indicators from the documents.`,
    translation: `Review translation needs for legal terminology. Preserve defined terms, statutory references, and party names. Note where Hindi/regional language equivalents may alter legal meaning.`,
    advisory: `Provide regulatory advisory under Indian law, including RBI, SEBI, and FEMA considerations where relevant.`,
    litigation: `Assess litigation posture under Indian procedure. Identify causes of action, limitation, forum, interim relief, and evidence risks.`,
    arbitration: `Assess arbitration clauses and disputes under the Arbitration and Conciliation Act, 1996, including seat, institutional rules, and Section 34/9 risks.`,
};

const JSON_OUTPUT_INSTRUCTIONS = (workflow: LegalAntWorkflow) => `
You are executing inside Troy on behalf of LegalAnt. Follow the agent instructions above.
Apply LegalAnt universal standards (HITL awareness, citation standard, Indian law default, hallucination defence).

Return ONLY valid JSON matching this schema:
{
  "matter_id": "string",
  "workflow": "${workflow}",
  "summary": "string",
  "findings": [
    {
      "severity": "low|medium|high|critical",
      "issue": "string",
      "why_it_matters": "string",
      "suggested_change": "string",
      "citation": "string",
      "confidence": 0.0
    }
  ],
  "red_flags": ["string"],
  "next_actions": ["string"],
  "source_docs": [{"document_id":"string","filename":"string"}],
  "model_used": "string"
}

Rules:
- Use Indian legal context and terminology from the loaded LegalAnt agent/skills.
- Be specific and cite document clause, page, or statute where possible.
- If documents are empty, state limitations clearly in summary and next_actions.
- Never return markdown or prose outside the JSON object.`;

export function buildWorkflowSystemPrompt(
    workflow: LegalAntWorkflow,
    bundle?: LegalAntAgentBundle,
): string {
    const loaded = bundle ?? loadLegalAntAgentBundle(workflow);

    if (loaded.source === "legalant-repo" && loaded.agent_prompt) {
        const orchestratorNote = loaded.orchestrator_id
            ? `\nOrchestrator context: routed via LegalAnt ${loaded.orchestrator_id}.\n`
            : "";
        const skillsBlock = loaded.skills_prompt
            ? `\n\n## LegalAnt Skills\n${loaded.skills_prompt}`
            : "";

        return `${orchestratorNote}## LegalAnt Agent: ${loaded.agent_id}\n${loaded.agent_prompt}${skillsBlock}${JSON_OUTPUT_INSTRUCTIONS(workflow)}`;
    }

    return `You are LegalAnt, an Indian legal workflow engine integrated with Troy.
${WORKFLOW_GUIDANCE[workflow]}
${JSON_OUTPUT_INSTRUCTIONS(workflow)}`;
}

export function buildWorkflowUserPrompt(args: {
    matter_id: string;
    workflow: LegalAntWorkflow;
    jurisdiction: string;
    user_query: string;
    documents: Array<{
        document_id: string;
        filename: string;
        text: string;
    }>;
    workflow_metadata?: Record<string, unknown>;
    agent_id?: string;
}): string {
    const docBlocks = args.documents
        .map(
            (doc) =>
                `--- Document: ${doc.filename} (id: ${doc.document_id}) ---\n${doc.text || "[No extractable text]"}`,
        )
        .join("\n\n");

    const metadata =
        args.workflow_metadata && Object.keys(args.workflow_metadata).length > 0
            ? `\nWorkflow metadata:\n${JSON.stringify(args.workflow_metadata, null, 2)}`
            : "";

    const agentLine = args.agent_id
        ? `LegalAnt agent: ${args.agent_id}\n`
        : "";

    return `${agentLine}Matter ID: ${args.matter_id}
Workflow: ${args.workflow}
Jurisdiction: ${args.jurisdiction}
User query: ${args.user_query || "(none provided)"}${metadata}

Documents:
${docBlocks || "(no documents supplied)"}`;
}
