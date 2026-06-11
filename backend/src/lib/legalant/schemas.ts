import type {
    FindingSeverity,
    LegalAntFinding,
    LegalAntResponse,
    LegalAntWorkflow,
    LegalAntWorkflowRequest,
} from "./types";
import { LegalAntError } from "./errors";

const VALID_WORKFLOWS = new Set<LegalAntWorkflow>([
    "contract_review",
    "legal_research",
    "redline",
    "dd",
    "mca",
    "translation",
    "advisory",
    "litigation",
    "arbitration",
]);

const VALID_SEVERITIES = new Set<FindingSeverity>([
    "low",
    "medium",
    "high",
    "critical",
]);

function isPlainObject(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asString(value: unknown): string | null {
    return typeof value === "string" && value.trim().length > 0
        ? value.trim()
        : null;
}

function asStringArray(value: unknown): string[] {
    if (!Array.isArray(value)) return [];
    return value
        .filter((item): item is string => typeof item === "string")
        .map((item) => item.trim())
        .filter(Boolean);
}

function asDocumentIds(value: unknown): string[] {
    if (!Array.isArray(value)) return [];
    return value
        .filter((item): item is string => typeof item === "string")
        .map((item) => item.trim())
        .filter(Boolean);
}

export function parseWorkflowRequest(body: unknown): LegalAntWorkflowRequest {
    if (!isPlainObject(body)) {
        throw new LegalAntError({
            code: "INVALID_REQUEST",
            message: "Request body must be a JSON object",
        });
    }

    const matter_id = asString(body.matter_id);
    if (!matter_id) {
        throw new LegalAntError({
            code: "MISSING_MATTER_ID",
            message: "matter_id is required",
        });
    }

    const user_query = asString(body.user_query) ?? "";
    const jurisdiction = asString(body.jurisdiction) ?? "India";
    const document_ids = asDocumentIds(body.document_ids);
    const workflow_metadata = isPlainObject(body.workflow_metadata)
        ? body.workflow_metadata
        : undefined;

    return {
        matter_id,
        document_ids,
        user_query,
        jurisdiction,
        workflow_metadata,
    };
}

export function assertValidWorkflow(workflow: string): LegalAntWorkflow {
    if (!VALID_WORKFLOWS.has(workflow as LegalAntWorkflow)) {
        throw new LegalAntError({
            code: "UNSUPPORTED_WORKFLOW",
            message: `Unsupported workflow: ${workflow}`,
        });
    }
    return workflow as LegalAntWorkflow;
}

function parseFinding(raw: unknown): LegalAntFinding | null {
    if (!isPlainObject(raw)) return null;
    const severity = asString(raw.severity);
    if (!severity || !VALID_SEVERITIES.has(severity as FindingSeverity)) {
        return null;
    }
    const issue = asString(raw.issue);
    if (!issue) return null;

    const confidenceRaw = raw.confidence;
    const confidence =
        typeof confidenceRaw === "number" && Number.isFinite(confidenceRaw)
            ? Math.min(1, Math.max(0, confidenceRaw))
            : 0.5;

    return {
        severity: severity as FindingSeverity,
        issue,
        why_it_matters: asString(raw.why_it_matters) ?? "",
        suggested_change: asString(raw.suggested_change) ?? "",
        citation: asString(raw.citation) ?? "",
        confidence,
    };
}

function parseSourceDocs(raw: unknown): LegalAntResponse["source_docs"] {
    if (!Array.isArray(raw)) return [];
    const docs: LegalAntResponse["source_docs"] = [];
    for (const item of raw) {
        if (!isPlainObject(item)) continue;
        const document_id = asString(item.document_id);
        const filename = asString(item.filename);
        if (!document_id || !filename) continue;
        docs.push({ document_id, filename });
    }
    return docs;
}

export function validateLegalAntResponse(
    raw: unknown,
    expected: {
        matter_id: string;
        workflow: LegalAntWorkflow;
    },
): LegalAntResponse {
    if (!isPlainObject(raw)) {
        throw new LegalAntError({
            code: "RESPONSE_VALIDATION_FAILED",
            message: "LegalAnt response must be a JSON object",
            matter_id: expected.matter_id,
        });
    }

    const matter_id = asString(raw.matter_id) ?? expected.matter_id;
    const workflow = asString(raw.workflow);
    if (!workflow || !VALID_WORKFLOWS.has(workflow as LegalAntWorkflow)) {
        throw new LegalAntError({
            code: "RESPONSE_VALIDATION_FAILED",
            message: "LegalAnt response has an invalid workflow field",
            matter_id: expected.matter_id,
        });
    }

    const summary = asString(raw.summary);
    if (!summary) {
        throw new LegalAntError({
            code: "RESPONSE_VALIDATION_FAILED",
            message: "LegalAnt response must include a summary",
            matter_id: expected.matter_id,
        });
    }

    const findingsRaw = Array.isArray(raw.findings) ? raw.findings : [];
    const findings = findingsRaw
        .map(parseFinding)
        .filter((item): item is LegalAntFinding => item !== null);

    return {
        matter_id,
        workflow: workflow as LegalAntWorkflow,
        summary,
        findings,
        red_flags: asStringArray(raw.red_flags),
        next_actions: asStringArray(raw.next_actions),
        source_docs: parseSourceDocs(raw.source_docs),
        model_used: asString(raw.model_used) ?? "unknown",
    };
}

export function buildEmptyResponse(args: {
    matter_id: string;
    workflow: LegalAntWorkflow;
    model_used: string;
    source_docs: LegalAntResponse["source_docs"];
    summary?: string;
}): LegalAntResponse {
    return {
        matter_id: args.matter_id,
        workflow: args.workflow,
        summary:
            args.summary ??
            "No material issues were identified in the supplied documents.",
        findings: [],
        red_flags: [],
        next_actions: [],
        source_docs: args.source_docs,
        model_used: args.model_used,
    };
}
