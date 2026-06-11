export const SUPABASE_SERVICE_KEY_HINT =
    "Set SUPABASE_SECRET_KEY to your Supabase service role secret (Dashboard → Project Settings → API → service_role / sb_secret_…). Do not use the publishable or anon key.";

/** True when the backend secret looks like a browser/publishable key. */
export function isPublishableSupabaseKey(key: string): boolean {
    const normalized = key.trim().toLowerCase();
    return (
        normalized.startsWith("sb_publishable_") ||
        normalized.includes("publishable")
    );
}

export function validateSupabaseServiceKey(key: string | undefined): string | null {
    const trimmed = key?.trim() ?? "";
    if (!trimmed) {
        return "SUPABASE_SECRET_KEY is not configured in backend/.env";
    }
    if (isPublishableSupabaseKey(trimmed)) {
        return SUPABASE_SERVICE_KEY_HINT;
    }
    return null;
}

export function validateApiKeyEncryptionSecret(
    secret: string | undefined,
): string | null {
    const trimmed = secret?.trim() ?? "";
    if (!trimmed) {
        return "USER_API_KEYS_ENCRYPTION_SECRET is not configured in backend/.env. Generate one with: openssl rand -hex 32";
    }
    if (trimmed.length < 32) {
        return "USER_API_KEYS_ENCRYPTION_SECRET must be at least 32 characters. Generate one with: openssl rand -hex 32";
    }
    return null;
}
