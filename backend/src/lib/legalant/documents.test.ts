import { describe, expect, it, vi, beforeEach } from "vitest";
import { loadMatterDocuments } from "./documents";
import { LegalAntError } from "./errors";

function createMockDb(options: {
    project?: { id: string; user_id: string; shared_with: string[] | null } | null;
    documents?: Record<
        string,
        {
            id: string;
            user_id: string;
            project_id: string | null;
            filename: string | null;
            file_type: string | null;
            status: string | null;
        } | null
    >;
}) {
    return {
        from: vi.fn((table: string) => {
            if (table === "projects") {
                return {
                    select: vi.fn(() => ({
                        eq: vi.fn(() => ({
                            single: vi.fn(async () => ({
                                data: options.project ?? null,
                                error: options.project ? null : { message: "not found" },
                            })),
                        })),
                    })),
                };
            }
            if (table === "documents") {
                return {
                    select: vi.fn(() => ({
                        eq: vi.fn((_col: string, id: string) => ({
                            single: vi.fn(async () => ({
                                data: options.documents?.[id] ?? null,
                                error: options.documents?.[id]
                                    ? null
                                    : { message: "not found" },
                            })),
                        })),
                    })),
                };
            }
            return {
                select: vi.fn(() => ({
                    eq: vi.fn(() => ({
                        single: vi.fn(async () => ({ data: null, error: null })),
                    })),
                })),
            };
        }),
    } as never;
}

vi.mock("../documentVersions", () => ({
    loadActiveVersion: vi.fn(async () => null),
}));

vi.mock("../storage", () => ({
    downloadFile: vi.fn(async () => null),
}));

describe("LegalAnt document linking", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("denies access when matter is not visible to user", async () => {
        const db = createMockDb({ project: null });
        await expect(
            loadMatterDocuments({
                matter_id: "matter-1",
                document_ids: ["doc-1"],
                userId: "user-1",
                userEmail: "user@example.com",
                db,
            }),
        ).rejects.toMatchObject({
            code: "ACCESS_DENIED",
            matter_id: "matter-1",
        });
    });

    it("rejects documents not linked to the matter", async () => {
        const db = createMockDb({
            project: {
                id: "matter-1",
                user_id: "user-1",
                shared_with: [],
            },
            documents: {
                "doc-1": {
                    id: "doc-1",
                    user_id: "user-1",
                    project_id: "other-matter",
                    filename: "a.pdf",
                    file_type: "pdf",
                    status: "ready",
                },
            },
        });

        await expect(
            loadMatterDocuments({
                matter_id: "matter-1",
                document_ids: ["doc-1"],
                userId: "user-1",
                userEmail: "user@example.com",
                db,
            }),
        ).rejects.toMatchObject({
            code: "DOCUMENT_NOT_FOUND",
            matter_id: "matter-1",
        });
    });

    it("returns empty array when no document_ids supplied", async () => {
        const db = createMockDb({
            project: {
                id: "matter-1",
                user_id: "user-1",
                shared_with: [],
            },
        });

        const docs = await loadMatterDocuments({
            matter_id: "matter-1",
            document_ids: [],
            userId: "user-1",
            userEmail: "user@example.com",
            db,
        });

        expect(docs).toEqual([]);
    });
});
