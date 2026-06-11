import { describe, expect, it } from "vitest";
import {
    isPublishableSupabaseKey,
    validateApiKeyEncryptionSecret,
    validateSupabaseServiceKey,
} from "./supabaseConfig";

describe("supabaseConfig", () => {
    it("detects publishable keys", () => {
        expect(isPublishableSupabaseKey("sb_publishable_abc")).toBe(true);
        expect(isPublishableSupabaseKey("sb_secret_abc")).toBe(false);
    });

    it("rejects missing or publishable service keys", () => {
        expect(validateSupabaseServiceKey(undefined)).toMatch(
            /not configured/i,
        );
        expect(validateSupabaseServiceKey("sb_publishable_x")).toMatch(
            /service role/i,
        );
        expect(validateSupabaseServiceKey("sb_secret_x")).toBeNull();
    });

    it("validates encryption secret length", () => {
        expect(validateApiKeyEncryptionSecret(undefined)).toMatch(
            /not configured/i,
        );
        expect(validateApiKeyEncryptionSecret("short")).toMatch(/32 characters/i);
        expect(validateApiKeyEncryptionSecret("a".repeat(32))).toBeNull();
    });
});
