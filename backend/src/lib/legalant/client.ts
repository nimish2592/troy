import type {
    LegalAntResponse,
    LegalAntWorkflow,
    LegalAntWorkflowRequest,
} from "./types";
import { getLegalAntConfig } from "./config";
import { LegalAntError } from "./errors";
import { validateLegalAntResponse } from "./schemas";

export interface LegalAntClientPayload extends LegalAntWorkflowRequest {
    workflow: LegalAntWorkflow;
    documents: Array<{
        document_id: string;
        filename: string;
        text: string;
    }>;
}

async function sleep(ms: number): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, ms));
}

export async function callExternalLegalAnt(
    payload: LegalAntClientPayload,
): Promise<LegalAntResponse> {
    const config = getLegalAntConfig();
    if (!config.baseUrl) {
        throw new LegalAntError({
            code: "SERVICE_UNAVAILABLE",
            message: "LegalAnt external service is not configured",
            matter_id: payload.matter_id,
        });
    }

    const url = `${config.baseUrl.replace(/\/$/, "")}/workflows/${payload.workflow}`;
    let lastError: unknown = null;

    for (let attempt = 0; attempt <= config.maxRetries; attempt++) {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), config.timeoutMs);

        try {
            const headers: Record<string, string> = {
                "Content-Type": "application/json",
                Accept: "application/json",
            };
            if (config.apiKey) {
                headers.Authorization = `Bearer ${config.apiKey}`;
            }

            const response = await fetch(url, {
                method: "POST",
                headers,
                body: JSON.stringify(payload),
                signal: controller.signal,
            });

            if (!response.ok) {
                const detail = await safeReadDetail(response);
                throw new LegalAntError({
                    code: "EXTERNAL_SERVICE_ERROR",
                    message:
                        detail ??
                        `LegalAnt service returned HTTP ${response.status}`,
                    matter_id: payload.matter_id,
                });
            }

            const json = await response.json();
            return validateLegalAntResponse(json, {
                matter_id: payload.matter_id,
                workflow: payload.workflow,
            });
        } catch (err) {
            lastError = err;
            if (err instanceof LegalAntError) throw err;
            if (isAbortError(err)) {
                throw new LegalAntError({
                    code: "SERVICE_TIMEOUT",
                    message: "LegalAnt service request timed out",
                    matter_id: payload.matter_id,
                });
            }
            if (attempt < config.maxRetries) {
                await sleep(config.retryDelayMs * (attempt + 1));
                continue;
            }
        } finally {
            clearTimeout(timeout);
        }
    }

    throw new LegalAntError({
        code: "EXTERNAL_SERVICE_ERROR",
        message:
            lastError instanceof Error
                ? lastError.message
                : "LegalAnt service request failed",
        matter_id: payload.matter_id,
    });
}

export function isExternalLegalAntConfigured(): boolean {
    const config = getLegalAntConfig();
    return Boolean(config.baseUrl);
}

async function safeReadDetail(response: Response): Promise<string | null> {
    try {
        const json = (await response.json()) as { detail?: unknown };
        if (typeof json.detail === "string") return json.detail;
    } catch {
        // ignore
    }
    return null;
}

function isAbortError(err: unknown): boolean {
    return (
        err instanceof Error &&
        (err.name === "AbortError" || err.message.includes("aborted"))
    );
}
