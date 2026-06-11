import type { LegalAntRouteResult, LegalAntWorkflow } from "./types";
import { completeText } from "../llm";
import type { UserApiKeys } from "../llm";
import { LegalAntError } from "./errors";

const KEYWORD_RULES: Array<{
    workflow: LegalAntWorkflow;
    patterns: RegExp[];
    reason: string;
}> = [
    {
        workflow: "redline",
        patterns: [
            /\bredline\b/i,
            /\btrack(?:ed)?\s+changes?\b/i,
            /\bcompare\s+versions?\b/i,
            /\bmarkup\b/i,
        ],
        reason: "Query mentions redline or document comparison",
    },
    {
        workflow: "mca",
        patterns: [
            /\bmca\b/i,
            /\bministry\s+of\s+corporate\s+affairs\b/i,
            /\broc\b/i,
            /\bcompanies\s+act\b/i,
            /\bcorporate\s+diligence\b/i,
            /\bfinanvo\b/i,
        ],
        reason: "Query mentions MCA or corporate registry diligence",
    },
    {
        workflow: "dd",
        patterns: [
            /\bdue\s+diligence\b/i,
            /\bdd\b/i,
            /\bdata\s+room\b/i,
            /\bvendor\s+diligence\b/i,
            /\btarget\s+review\b/i,
        ],
        reason: "Query mentions due diligence",
    },
    {
        workflow: "translation",
        patterns: [
            /\btranslat(e|ion)\b/i,
            /\bhindi\b/i,
            /\bvernacular\b/i,
            /\bbilingual\b/i,
        ],
        reason: "Query mentions translation or vernacular language",
    },
    {
        workflow: "litigation",
        patterns: [
            /\blitigat(e|ion)\b/i,
            /\bcivil\s+suit\b/i,
            /\bwrit\s+petition\b/i,
            /\bplaint\b/i,
            /\bappeal\b/i,
        ],
        reason: "Query mentions litigation proceedings",
    },
    {
        workflow: "arbitration",
        patterns: [
            /\barbitrat(e|ion)\b/i,
            /\bsection\s+34\b/i,
            /\bsection\s+9\b/i,
            /\bseat\s+of\s+arbitration\b/i,
        ],
        reason: "Query mentions arbitration",
    },
    {
        workflow: "advisory",
        patterns: [
            /\brbi\b/i,
            /\bsebi\b/i,
            /\bfema\b/i,
            /\bregulatory\b/i,
            /\bcompliance\s+advisory\b/i,
            /\bforeign\s+exchange\b/i,
        ],
        reason: "Query mentions RBI, SEBI, FEMA, or regulatory advisory",
    },
    {
        workflow: "legal_research",
        patterns: [
            /\bresearch\b/i,
            /\bcase\s+law\b/i,
            /\bprecedent\b/i,
            /\bstatute\b/i,
            /\bsection\s+\d+/i,
            /\bindian\s+kanoon\b/i,
        ],
        reason: "Query mentions legal research or case law",
    },
    {
        workflow: "contract_review",
        patterns: [
            /\bcontract\b/i,
            /\bagreement\b/i,
            /\bmsa\b/i,
            /\bnda\b/i,
            /\bclause\b/i,
            /\breview\b/i,
            /\bindemn/i,
            /\btermination\b/i,
        ],
        reason: "Query mentions contract review or agreement terms",
    },
];

const VALID_WORKFLOWS: LegalAntWorkflow[] = [
    "contract_review",
    "legal_research",
    "redline",
    "dd",
    "mca",
    "translation",
    "advisory",
    "litigation",
    "arbitration",
];

export function routeDeterministic(args: {
    user_query: string;
    workflow_metadata?: Record<string, unknown>;
    explicit_workflow?: LegalAntWorkflow;
}): LegalAntRouteResult | null {
    if (args.explicit_workflow) {
        return {
            workflow: args.explicit_workflow,
            confidence: 1,
            method: "deterministic",
            reason: "Workflow explicitly specified by endpoint",
        };
    }

    const metadataWorkflow = args.workflow_metadata?.workflow;
    if (
        typeof metadataWorkflow === "string" &&
        VALID_WORKFLOWS.includes(metadataWorkflow as LegalAntWorkflow)
    ) {
        return {
            workflow: metadataWorkflow as LegalAntWorkflow,
            confidence: 1,
            method: "deterministic",
            reason: "Workflow specified in workflow_metadata",
        };
    }

    const query = args.user_query.trim();
    if (!query) return null;

    for (const rule of KEYWORD_RULES) {
        if (rule.patterns.some((pattern) => pattern.test(query))) {
            return {
                workflow: rule.workflow,
                confidence: 0.85,
                method: "deterministic",
                reason: rule.reason,
            };
        }
    }

    return null;
}

export async function routeWithLlmFallback(args: {
    user_query: string;
    jurisdiction?: string;
    model: string;
    apiKeys?: UserApiKeys;
}): Promise<LegalAntRouteResult> {
    const query = args.user_query.trim();
    if (!query) {
        return {
            workflow: "contract_review",
            confidence: 0.4,
            method: "deterministic",
            reason: "Empty query defaults to contract_review",
        };
    }

    const systemPrompt = `You classify Indian legal workflow requests into exactly one workflow.
Respond with JSON only: {"workflow":"...", "confidence":0.0-1.0, "reason":"..."}.
Allowed workflows: ${VALID_WORKFLOWS.join(", ")}.`;

    const user = `Jurisdiction: ${args.jurisdiction ?? "India"}
User query: ${query}`;

    try {
        const raw = await completeText({
            model: args.model,
            systemPrompt,
            user,
            maxTokens: 256,
            apiKeys: args.apiKeys,
        });
        const parsed = extractJsonObject(raw);
        const workflow = parsed?.workflow;
        if (
            typeof workflow === "string" &&
            VALID_WORKFLOWS.includes(workflow as LegalAntWorkflow)
        ) {
            const confidenceRaw = parsed?.confidence;
            const confidence =
                typeof confidenceRaw === "number" &&
                Number.isFinite(confidenceRaw)
                    ? Math.min(1, Math.max(0, confidenceRaw))
                    : 0.6;
            return {
                workflow: workflow as LegalAntWorkflow,
                confidence,
                method: "llm",
                reason:
                    typeof parsed?.reason === "string"
                        ? parsed.reason
                        : "LLM classification",
            };
        }
    } catch {
        // Fall through to default.
    }

    return {
        workflow: "advisory",
        confidence: 0.35,
        method: "llm",
        reason: "LLM routing unavailable; defaulted to advisory",
    };
}

export async function classifyWorkflow(args: {
    user_query: string;
    jurisdiction?: string;
    workflow_metadata?: Record<string, unknown>;
    explicit_workflow?: LegalAntWorkflow;
    routingModel: string;
    apiKeys?: UserApiKeys;
    allowLlmFallback?: boolean;
}): Promise<LegalAntRouteResult> {
    const deterministic = routeDeterministic({
        user_query: args.user_query,
        workflow_metadata: args.workflow_metadata,
        explicit_workflow: args.explicit_workflow,
    });
    if (deterministic && deterministic.confidence >= 0.8) {
        return deterministic;
    }

    if (args.allowLlmFallback === false) {
        if (deterministic) return deterministic;
        throw new LegalAntError({
            code: "ROUTING_FAILED",
            message: "Could not classify workflow from query",
        });
    }

    const llmResult = await routeWithLlmFallback({
        user_query: args.user_query,
        jurisdiction: args.jurisdiction,
        model: args.routingModel,
        apiKeys: args.apiKeys,
    });

    if (deterministic && deterministic.confidence > llmResult.confidence) {
        return deterministic;
    }

    return llmResult;
}

function extractJsonObject(raw: string): Record<string, unknown> | null {
    const trimmed = raw.trim();
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    const candidate = fenced?.[1]?.trim() ?? trimmed;
    const start = candidate.indexOf("{");
    const end = candidate.lastIndexOf("}");
    if (start < 0 || end <= start) return null;
    try {
        const parsed = JSON.parse(candidate.slice(start, end + 1));
        return typeof parsed === "object" && parsed !== null
            ? (parsed as Record<string, unknown>)
            : null;
    } catch {
        return null;
    }
}
