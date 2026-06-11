import type { LegalAntWorkflow } from "./types";

export type LegalAntErrorCode =
    | "INVALID_REQUEST"
    | "MISSING_MATTER_ID"
    | "MATTER_NOT_FOUND"
    | "ACCESS_DENIED"
    | "DOCUMENT_NOT_FOUND"
    | "DOCUMENTS_EMPTY"
    | "UNSUPPORTED_WORKFLOW"
    | "ROUTING_FAILED"
    | "MODEL_FAILURE"
    | "SERVICE_UNAVAILABLE"
    | "SERVICE_TIMEOUT"
    | "EXTERNAL_SERVICE_ERROR"
    | "RESPONSE_VALIDATION_FAILED";

export class LegalAntError extends Error {
    readonly code: LegalAntErrorCode;
    readonly status: number;
    readonly matter_id: string | null;

    constructor(args: {
        code: LegalAntErrorCode;
        message: string;
        status?: number;
        matter_id?: string | null;
    }) {
        super(args.message);
        this.name = "LegalAntError";
        this.code = args.code;
        this.status = args.status ?? statusForCode(args.code);
        this.matter_id = args.matter_id ?? null;
    }

    toJSON() {
        return {
            code: this.code,
            detail: this.message,
            matter_id: this.matter_id,
        };
    }
}

function statusForCode(code: LegalAntErrorCode): number {
    switch (code) {
        case "INVALID_REQUEST":
        case "MISSING_MATTER_ID":
        case "DOCUMENTS_EMPTY":
        case "UNSUPPORTED_WORKFLOW":
        case "RESPONSE_VALIDATION_FAILED":
            return 400;
        case "ACCESS_DENIED":
            return 404;
        case "MATTER_NOT_FOUND":
        case "DOCUMENT_NOT_FOUND":
            return 404;
        case "SERVICE_TIMEOUT":
            return 504;
        case "SERVICE_UNAVAILABLE":
        case "EXTERNAL_SERVICE_ERROR":
        case "MODEL_FAILURE":
        case "ROUTING_FAILED":
            return 502;
        default:
            return 500;
    }
}

export function isLegalAntError(err: unknown): err is LegalAntError {
    return err instanceof LegalAntError;
}

export const WORKFLOW_ENDPOINT_MAP: Record<string, LegalAntWorkflow> = {
    review: "contract_review",
    research: "legal_research",
    redline: "redline",
    dd: "dd",
    mca: "mca",
    translate: "translation",
    translation: "translation",
    advisory: "advisory",
    litigation: "litigation",
    arbitration: "arbitration",
};
