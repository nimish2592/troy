import { DEFAULT_TABULAR_MODEL } from "../llm/models";

export interface LegalAntConfig {
    baseUrl: string | null;
    apiKey: string | null;
    model: string;
    modelProvider: "anthropic" | "openai" | "gemini" | "auto";
    timeoutMs: number;
    maxRetries: number;
    retryDelayMs: number;
    routingModel: string;
    enabled: boolean;
}

function envInt(name: string, fallback: number): number {
    const raw = process.env[name];
    if (!raw) return fallback;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

function resolveProvider(
    raw: string | undefined,
): LegalAntConfig["modelProvider"] {
    const value = (raw ?? "auto").toLowerCase();
    if (
        value === "anthropic" ||
        value === "openai" ||
        value === "gemini" ||
        value === "auto"
    ) {
        return value;
    }
    return "auto";
}

export function getLegalAntConfig(): LegalAntConfig {
    const baseUrl = process.env.LEGALANT_BASE_URL?.trim() || null;
    const apiKey = process.env.LEGALANT_API_KEY?.trim() || null;

    return {
        baseUrl,
        apiKey,
        model: process.env.LEGALANT_MODEL?.trim() || DEFAULT_TABULAR_MODEL,
        modelProvider: resolveProvider(process.env.LEGALANT_MODEL_PROVIDER),
        timeoutMs: envInt("LEGALANT_TIMEOUT_MS", 120_000),
        maxRetries: envInt("LEGALANT_MAX_RETRIES", 2),
        retryDelayMs: envInt("LEGALANT_RETRY_DELAY_MS", 1_000),
        routingModel:
            process.env.LEGALANT_ROUTING_MODEL?.trim() ||
            process.env.LEGALANT_MODEL?.trim() ||
            DEFAULT_TABULAR_MODEL,
        enabled: process.env.LEGALANT_ENABLED !== "false",
    };
}
