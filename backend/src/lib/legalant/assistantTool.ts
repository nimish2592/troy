import type { DocIndex } from "../chatTools";
import type { UserApiKeys } from "../llm";
import type { createServerSupabase } from "../supabase";
import {
    executeLegalAntWorkflow,
    routeAndExecuteLegalAnt,
} from "./orchestrator";
import { assertValidWorkflow } from "./schemas";
import type { LegalAntResponse, LegalAntWorkflow } from "./types";
import { loadLegalAntAgentBundle } from "./agentLoader";
import { LegalAntError } from "./errors";

export const LEGALANT_TOOL_NAMES = {
    runWorkflow: "legalant_run_workflow",
} as const;

export type LegalAntToolEvent = {
    type: "legalant_workflow";
    workflow: string;
    agent_id?: string;
    summary?: string;
    finding_count?: number;
    red_flag_count?: number;
    model_used?: string;
    response?: LegalAntResponse;
    error?: string;
    isStreaming?: boolean;
};

export const LEGALANT_SYSTEM_PROMPT = `LEGALANT (INDIAN LAW):
When the user asks for Indian legal document analysis, contract review, due diligence, MCA/corporate checks, redline comparison, litigation or arbitration support, regulatory advisory (RBI/SEBI/FEMA), or legal translation, use legalant_run_workflow.
LegalAnt loads specialist agents from the in-repo LegalAnt asset library (document-review-agent, legal-research-agent, lexis routing, etc.).

Rules:
- Prefer legalant_run_workflow over ad-hoc analysis when the request fits an Indian legal workflow.
- Pass doc-N slugs from the project document list in document_ids when specific files matter.
- Summarize LegalAnt findings clearly in your final answer; cite document clauses where provided in findings.
- LegalAnt output is AI-generated and requires qualified advocate review before external reliance.`;

export const LEGALANT_TOOLS = [
    {
        type: "function",
        function: {
            name: LEGALANT_TOOL_NAMES.runWorkflow,
            description:
                "Run a LegalAnt Indian legal workflow on project documents. Returns structured findings, red flags, citations, and suggested changes from the appropriate LegalAnt agent.",
            parameters: {
                type: "object",
                properties: {
                    workflow: {
                        type: "string",
                        enum: [
                            "auto",
                            "contract_review",
                            "legal_research",
                            "redline",
                            "dd",
                            "mca",
                            "translation",
                            "advisory",
                            "litigation",
                            "arbitration",
                        ],
                        description:
                            "Workflow to run. Use auto to let LegalAnt classify from the user query.",
                    },
                    user_query: {
                        type: "string",
                        description:
                            "The user's legal task or question for LegalAnt.",
                    },
                    document_ids: {
                        type: "array",
                        items: { type: "string" },
                        description:
                            "Project document slugs (doc-0, doc-1) or UUIDs to analyze.",
                    },
                    jurisdiction: {
                        type: "string",
                        description: "Defaults to India.",
                    },
                },
                required: ["user_query"],
            },
        },
    },
] as const;

function resolveDocumentUuids(
    rawIds: unknown,
    docIndex?: DocIndex,
): string[] {
    if (!Array.isArray(rawIds)) return [];
    const uuids: string[] = [];
    for (const raw of rawIds) {
        if (typeof raw !== "string" || !raw.trim()) continue;
        const value = raw.trim();
        if (docIndex?.[value]?.document_id) {
            uuids.push(docIndex[value].document_id);
            continue;
        }
        if (/^[0-9a-f-]{36}$/i.test(value)) {
            uuids.push(value);
        }
    }
    return [...new Set(uuids)];
}

export async function runLegalAntTool(args: {
    toolArgs: Record<string, unknown>;
    projectId: string;
    userId: string;
    userEmail: string | null;
    db: ReturnType<typeof createServerSupabase>;
    docIndex?: DocIndex;
    apiKeys?: UserApiKeys;
    write: (line: string) => void;
}): Promise<{ event: LegalAntToolEvent; toolContent: string }> {
    const user_query =
        typeof args.toolArgs.user_query === "string"
            ? args.toolArgs.user_query.trim()
            : "";
    const workflowRaw =
        typeof args.toolArgs.workflow === "string"
            ? args.toolArgs.workflow.trim()
            : "auto";
    const jurisdiction =
        typeof args.toolArgs.jurisdiction === "string" &&
        args.toolArgs.jurisdiction.trim()
            ? args.toolArgs.jurisdiction.trim()
            : "India";
    const document_ids = resolveDocumentUuids(
        args.toolArgs.document_ids,
        args.docIndex,
    );

    const request = {
        matter_id: args.projectId,
        document_ids,
        user_query,
        jurisdiction,
    };

    args.write(
        `data: ${JSON.stringify({
            type: "legalant_workflow_start",
            workflow: workflowRaw,
            query: user_query,
        })}\n\n`,
    );

    try {
        let response: LegalAntResponse;
        let workflow = workflowRaw;

        if (workflowRaw === "auto") {
            const result = await routeAndExecuteLegalAnt({
                request,
                userId: args.userId,
                userEmail: args.userEmail,
                db: args.db,
                apiKeys: args.apiKeys,
            });
            response = result.response;
            workflow = result.route.workflow;
        } else {
            const explicit = assertValidWorkflow(workflowRaw);
            response = await executeLegalAntWorkflow({
                workflow: explicit,
                request,
                userId: args.userId,
                userEmail: args.userEmail,
                db: args.db,
                apiKeys: args.apiKeys,
            });
            workflow = explicit;
        }

        const agentBundle = loadLegalAntAgentBundle(
            response.workflow as LegalAntWorkflow,
        );

        const event: LegalAntToolEvent = {
            type: "legalant_workflow",
            workflow: response.workflow,
            agent_id: agentBundle.agent_id,
            summary: response.summary,
            finding_count: response.findings.length,
            red_flag_count: response.red_flags.length,
            model_used: response.model_used,
            response,
        };

        args.write(`data: ${JSON.stringify(event)}\n\n`);

        return {
            event,
            toolContent: JSON.stringify({
                workflow: response.workflow,
                agent_id: agentBundle.agent_id,
                summary: response.summary,
                findings: response.findings,
                red_flags: response.red_flags,
                next_actions: response.next_actions,
                source_docs: response.source_docs,
                model_used: response.model_used,
            }),
        };
    } catch (err) {
        const message =
            err instanceof LegalAntError
                ? err.message
                : err instanceof Error
                  ? err.message
                  : "LegalAnt workflow failed";
        const event: LegalAntToolEvent = {
            type: "legalant_workflow",
            workflow: workflowRaw,
            error: message,
        };
        args.write(`data: ${JSON.stringify(event)}\n\n`);
        return {
            event,
            toolContent: JSON.stringify({ error: message }),
        };
    }
}
