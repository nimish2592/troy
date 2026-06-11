/** LegalAnt workflow identifiers supported by the integration layer. */
export type LegalAntWorkflow =
    | "contract_review"
    | "legal_research"
    | "redline"
    | "dd"
    | "mca"
    | "translation"
    | "advisory"
    | "litigation"
    | "arbitration";

export type FindingSeverity = "low" | "medium" | "high" | "critical";

export interface LegalAntFinding {
    severity: FindingSeverity;
    issue: string;
    why_it_matters: string;
    suggested_change: string;
    citation: string;
    confidence: number;
}

export interface LegalAntSourceDoc {
    document_id: string;
    filename: string;
}

export interface LegalAntResponse {
    matter_id: string;
    workflow: LegalAntWorkflow;
    summary: string;
    findings: LegalAntFinding[];
    red_flags: string[];
    next_actions: string[];
    source_docs: LegalAntSourceDoc[];
    model_used: string;
}

export interface LegalAntWorkflowRequest {
    matter_id: string;
    document_ids: string[];
    user_query: string;
    jurisdiction?: string;
    workflow_metadata?: Record<string, unknown>;
}

export interface LegalAntRouteResult {
    workflow: LegalAntWorkflow;
    confidence: number;
    method: "deterministic" | "llm";
    reason: string;
}

export interface LegalAntDocumentContent {
    document_id: string;
    filename: string;
    file_type: string | null;
    text: string;
    matter_id: string | null;
}

export interface LegalAntExecutionContext {
    userId: string;
    userEmail: string | null;
    request: LegalAntWorkflowRequest;
    workflow: LegalAntWorkflow;
    documents: LegalAntDocumentContent[];
}
