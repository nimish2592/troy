import type { createServerSupabase } from "../supabase";
import { completeText } from "../llm";
import type { UserApiKeys } from "../llm";
import { getLegalAntConfig } from "./config";
import {
    callExternalLegalAnt,
    isExternalLegalAntConfigured,
    type LegalAntClientPayload,
} from "./client";
import { loadMatterDocuments, assertMatterExists } from "./documents";
import {
    buildWorkflowSystemPrompt,
    buildWorkflowUserPrompt,
} from "./prompts";
import {
    formatLegalAntModelUsed,
    loadLegalAntAgentBundle,
} from "./agentLoader";
import { classifyWorkflow } from "./router";
import {
    parseWorkflowRequest,
    validateLegalAntResponse,
    buildEmptyResponse,
} from "./schemas";
import type {
    LegalAntExecutionContext,
    LegalAntResponse,
    LegalAntRouteResult,
    LegalAntWorkflow,
    LegalAntWorkflowRequest,
} from "./types";
import { LegalAntError } from "./errors";

type Db = ReturnType<typeof createServerSupabase>;

export async function executeLegalAntWorkflow(args: {
    workflow: LegalAntWorkflow;
    request: LegalAntWorkflowRequest;
    userId: string;
    userEmail: string | null;
    db: Db;
    apiKeys?: UserApiKeys;
}): Promise<LegalAntResponse> {
    const config = getLegalAntConfig();
    if (!config.enabled) {
        throw new LegalAntError({
            code: "SERVICE_UNAVAILABLE",
            message: "LegalAnt integration is disabled",
            matter_id: args.request.matter_id,
        });
    }

    await assertMatterExists({
        matter_id: args.request.matter_id,
        userId: args.userId,
        userEmail: args.userEmail,
        db: args.db,
    });

    const documents = await loadMatterDocuments({
        matter_id: args.request.matter_id,
        document_ids: args.request.document_ids,
        userId: args.userId,
        userEmail: args.userEmail,
        db: args.db,
    });

    const context: LegalAntExecutionContext = {
        userId: args.userId,
        userEmail: args.userEmail,
        request: args.request,
        workflow: args.workflow,
        documents,
    };

    const payload: LegalAntClientPayload = {
        ...args.request,
        workflow: args.workflow,
        documents: documents.map((doc) => ({
            document_id: doc.document_id,
            filename: doc.filename,
            text: doc.text,
        })),
    };

    if (isExternalLegalAntConfigured()) {
        return callExternalLegalAnt(payload);
    }

    return executeLocalWorkflow(context, config.model, args.apiKeys);
}

export async function routeAndExecuteLegalAnt(args: {
    request: LegalAntWorkflowRequest;
    userId: string;
    userEmail: string | null;
    db: Db;
    apiKeys?: UserApiKeys;
}): Promise<{ route: LegalAntRouteResult; response: LegalAntResponse }> {
    const config = getLegalAntConfig();
    const route = await classifyWorkflow({
        user_query: args.request.user_query,
        jurisdiction: args.request.jurisdiction,
        workflow_metadata: args.request.workflow_metadata,
        routingModel: config.routingModel,
        apiKeys: args.apiKeys,
    });

    const response = await executeLegalAntWorkflow({
        workflow: route.workflow,
        request: args.request,
        userId: args.userId,
        userEmail: args.userEmail,
        db: args.db,
        apiKeys: args.apiKeys,
    });

    return { route, response };
}

export async function classifyLegalAntRequest(args: {
    body: unknown;
    userId: string;
    userEmail: string | null;
    db: Db;
    explicit_workflow?: LegalAntWorkflow;
    apiKeys?: UserApiKeys;
}): Promise<{ request: LegalAntWorkflowRequest; route: LegalAntRouteResult }> {
    const request = parseWorkflowRequest(args.body);
    await assertMatterExists({
        matter_id: request.matter_id,
        userId: args.userId,
        userEmail: args.userEmail,
        db: args.db,
    });

    const config = getLegalAntConfig();
    const route = await classifyWorkflow({
        user_query: request.user_query,
        jurisdiction: request.jurisdiction,
        workflow_metadata: request.workflow_metadata,
        explicit_workflow: args.explicit_workflow,
        routingModel: config.routingModel,
        apiKeys: args.apiKeys,
    });

    return { request, route };
}

async function executeLocalWorkflow(
    context: LegalAntExecutionContext,
    model: string,
    apiKeys?: UserApiKeys,
): Promise<LegalAntResponse> {
    const source_docs = context.documents.map((doc) => ({
        document_id: doc.document_id,
        filename: doc.filename,
    }));

    if (
        context.documents.length === 0 &&
        !context.request.user_query.trim()
    ) {
        const agentBundle = loadLegalAntAgentBundle(context.workflow);
        return buildEmptyResponse({
            matter_id: context.request.matter_id,
            workflow: context.workflow,
            model_used: formatLegalAntModelUsed({
                agent_id: agentBundle.agent_id,
                llm_model: model,
                source: agentBundle.source,
            }),
            source_docs,
            summary:
                "No documents or query were supplied. Upload matter documents or provide a query to run LegalAnt analysis.",
        });
    }

    const agentBundle = loadLegalAntAgentBundle(context.workflow);
    const systemPrompt = buildWorkflowSystemPrompt(
        context.workflow,
        agentBundle,
    );
    const user = buildWorkflowUserPrompt({
        matter_id: context.request.matter_id,
        workflow: context.workflow,
        jurisdiction: context.request.jurisdiction ?? "India",
        user_query: context.request.user_query,
        documents: context.documents,
        workflow_metadata: context.request.workflow_metadata,
        agent_id: agentBundle.agent_id,
    });

    const modelUsedLabel = formatLegalAntModelUsed({
        agent_id: agentBundle.agent_id,
        llm_model: model,
        source: agentBundle.source,
    });

    try {
        const raw = await completeText({
            model,
            systemPrompt,
            user,
            maxTokens: 4096,
            apiKeys,
        });
        const parsed = extractJsonObject(raw);
        if (!parsed) {
            throw new LegalAntError({
                code: "MODEL_FAILURE",
                message: "Model did not return valid JSON",
                matter_id: context.request.matter_id,
            });
        }

        parsed.matter_id = context.request.matter_id;
        parsed.workflow = context.workflow;
        parsed.model_used = modelUsedLabel;
        if (!Array.isArray(parsed.source_docs) || parsed.source_docs.length === 0) {
            parsed.source_docs = source_docs;
        }

        return validateLegalAntResponse(parsed, {
            matter_id: context.request.matter_id,
            workflow: context.workflow,
        });
    } catch (err) {
        if (err instanceof LegalAntError) throw err;
        throw new LegalAntError({
            code: "MODEL_FAILURE",
            message:
                err instanceof Error
                    ? err.message
                    : "LegalAnt model execution failed",
            matter_id: context.request.matter_id,
        });
    }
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
