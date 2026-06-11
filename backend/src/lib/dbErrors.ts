type PostgrestErrorLike = {
    code?: string;
    message?: string;
};

export function getDbErrorCode(error: unknown): string | null {
    if (!error || typeof error !== "object") return null;
    const code = (error as PostgrestErrorLike).code;
    return typeof code === "string" ? code : null;
}

/** PostgREST / Postgres signals that a table has not been created yet. */
export function isMissingSchemaError(error: unknown): boolean {
    const code = getDbErrorCode(error);
    return code === "PGRST205" || code === "42P01";
}

export const SCHEMA_SETUP_HINT =
    "Database schema is not applied. Open the Supabase SQL Editor and run the contents of backend/schema.sql, then restart the backend.";

export function schemaErrorDetail(error: unknown): string {
    if (isMissingSchemaError(error)) return SCHEMA_SETUP_HINT;
    if (error instanceof Error && error.message) return error.message;
    if (error && typeof error === "object" && "message" in error) {
        const message = (error as PostgrestErrorLike).message;
        if (typeof message === "string" && message) return message;
    }
    return "Database error";
}
