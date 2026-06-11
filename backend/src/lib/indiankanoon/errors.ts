export class IndianKanoonApiError extends Error {
    readonly status: number;
    readonly safeMessage: string;

    constructor(args: { status: number; message: string; safeMessage?: string }) {
        super(args.message);
        this.name = "IndianKanoonApiError";
        this.status = args.status;
        this.safeMessage = args.safeMessage ?? args.message;
    }

    toJSON() {
        return { detail: this.safeMessage };
    }
}

export class IndianKanoonAuthError extends IndianKanoonApiError {
    constructor(message = "Indian Kanoon authentication failed") {
        super({
            status: 401,
            message,
            safeMessage:
                "Indian Kanoon API authentication failed. Check INDIANKANOON_API_TOKEN on the server.",
        });
        this.name = "IndianKanoonAuthError";
    }
}

export class IndianKanoonRateLimitError extends IndianKanoonApiError {
    readonly retryAfterSeconds: number | null;

    constructor(retryAfterSeconds: number | null = null) {
        super({
            status: 429,
            message: retryAfterSeconds
                ? `Indian Kanoon rate limit exceeded. Retry after ${retryAfterSeconds}s.`
                : "Indian Kanoon rate limit exceeded.",
            safeMessage:
                "Indian Kanoon rate limit exceeded. Please wait a moment and try again.",
        });
        this.name = "IndianKanoonRateLimitError";
        this.retryAfterSeconds = retryAfterSeconds;
    }
}

export function isIndianKanoonError(
    err: unknown,
): err is IndianKanoonApiError {
    return err instanceof IndianKanoonApiError;
}

export function mapIndianKanoonHttpError(
    status: number,
    body: string,
): IndianKanoonApiError {
    const trimmed = body.trim();
    if (status === 401 || status === 403) {
        return new IndianKanoonAuthError(
            trimmed || "Indian Kanoon authentication failed",
        );
    }
    if (status === 404) {
        return new IndianKanoonApiError({
            status: 404,
            message: trimmed || "Document not found",
            safeMessage: "The requested legal document was not found.",
        });
    }
    if (status === 429) {
        const retryAfter = parseRetryAfter(trimmed);
        return new IndianKanoonRateLimitError(retryAfter);
    }
    if (status >= 500) {
        return new IndianKanoonApiError({
            status: 502,
            message: trimmed || `Indian Kanoon server error (${status})`,
            safeMessage:
                "Indian Kanoon is temporarily unavailable. Please try again later.",
        });
    }
    return new IndianKanoonApiError({
        status: status >= 400 && status < 600 ? status : 502,
        message: trimmed || `Indian Kanoon error (${status})`,
        safeMessage: "Unable to fetch data from Indian Kanoon.",
    });
}

function parseRetryAfter(body: string): number | null {
    const headerMatch = body.match(/retry[- ]after[:\s]+(\d+)/i);
    if (headerMatch?.[1]) return Number.parseInt(headerMatch[1], 10);
    const secondsMatch = body.match(/(\d+)\s*seconds?/i);
    if (secondsMatch?.[1]) return Number.parseInt(secondsMatch[1], 10);
    return null;
}
