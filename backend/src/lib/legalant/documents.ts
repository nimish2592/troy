import type { createServerSupabase } from "../supabase";
import { checkProjectAccess, ensureDocAccess } from "../access";
import { loadActiveVersion } from "../documentVersions";
import { downloadFile } from "../storage";
import { extractPdfText } from "../chatTools";
import { extractDocxBodyText } from "../docxTrackedChanges";
import type { LegalAntDocumentContent } from "./types";
import { LegalAntError } from "./errors";

type Db = ReturnType<typeof createServerSupabase>;

const MAX_DOC_CHARS = 80_000;
const MAX_TOTAL_CHARS = 200_000;

export async function loadMatterDocuments(args: {
    matter_id: string;
    document_ids: string[];
    userId: string;
    userEmail: string | null;
    db: Db;
}): Promise<LegalAntDocumentContent[]> {
    const access = await checkProjectAccess(
        args.matter_id,
        args.userId,
        args.userEmail,
        args.db,
    );
    if (!access.ok) {
        throw new LegalAntError({
            code: "ACCESS_DENIED",
            message: "Matter not found",
            matter_id: args.matter_id,
        });
    }

    if (args.document_ids.length === 0) {
        return [];
    }

    const uniqueIds = [...new Set(args.document_ids)];
    const docs: LegalAntDocumentContent[] = [];
    let totalChars = 0;

    for (const document_id of uniqueIds) {
        const { data: docRow, error } = await args.db
            .from("documents")
            .select("id, user_id, project_id, filename, file_type, status")
            .eq("id", document_id)
            .single();

        if (error || !docRow) {
            throw new LegalAntError({
                code: "DOCUMENT_NOT_FOUND",
                message: `Document not found: ${document_id}`,
                matter_id: args.matter_id,
            });
        }

        const doc = docRow as {
            id: string;
            user_id: string;
            project_id: string | null;
            filename: string | null;
            file_type: string | null;
            status: string | null;
        };

        if (doc.project_id !== args.matter_id) {
            throw new LegalAntError({
                code: "DOCUMENT_NOT_FOUND",
                message: `Document ${document_id} is not linked to matter ${args.matter_id}`,
                matter_id: args.matter_id,
            });
        }

        const docAccess = await ensureDocAccess(
            doc,
            args.userId,
            args.userEmail,
            args.db,
        );
        if (!docAccess.ok) {
            throw new LegalAntError({
                code: "DOCUMENT_NOT_FOUND",
                message: `Document not found: ${document_id}`,
                matter_id: args.matter_id,
            });
        }

        if (doc.status !== "ready") {
            throw new LegalAntError({
                code: "INVALID_REQUEST",
                message: `Document ${document_id} is not ready for analysis`,
                matter_id: args.matter_id,
            });
        }

        const version = await loadActiveVersion(document_id, args.db);
        if (!version?.storage_path) {
            throw new LegalAntError({
                code: "DOCUMENT_NOT_FOUND",
                message: `No readable version for document ${document_id}`,
                matter_id: args.matter_id,
            });
        }

        const raw = await downloadFile(version.storage_path);
        if (!raw) {
            throw new LegalAntError({
                code: "SERVICE_UNAVAILABLE",
                message: `Could not download document ${document_id}`,
                matter_id: args.matter_id,
            });
        }

        const file_type = version.file_type ?? doc.file_type;
        const text = await extractDocumentText(raw, file_type);
        const truncated =
            totalChars + text.length > MAX_TOTAL_CHARS
                ? text.slice(0, Math.max(0, MAX_TOTAL_CHARS - totalChars))
                : text.slice(0, MAX_DOC_CHARS);

        totalChars += truncated.length;

        docs.push({
            document_id,
            filename: version.filename ?? doc.filename ?? "document",
            file_type,
            text: truncated,
            matter_id: doc.project_id,
        });

        if (totalChars >= MAX_TOTAL_CHARS) break;
    }

    return docs;
}

async function extractDocumentText(
    raw: ArrayBuffer,
    file_type: string | null,
): Promise<string> {
    if (file_type === "pdf") {
        return extractPdfText(raw);
    }
    if (file_type === "docx" || file_type === "doc") {
        const body = await extractDocxBodyText(Buffer.from(raw));
        if (body) return body;
    }
    try {
        const mammoth = await import("mammoth");
        const result = await mammoth.extractRawText({
            buffer: Buffer.from(raw),
        });
        return result.value ?? "";
    } catch {
        return "";
    }
}

export async function assertMatterExists(args: {
    matter_id: string;
    userId: string;
    userEmail: string | null;
    db: Db;
}): Promise<void> {
    const access = await checkProjectAccess(
        args.matter_id,
        args.userId,
        args.userEmail,
        args.db,
    );
    if (!access.ok) {
        throw new LegalAntError({
            code: "MATTER_NOT_FOUND",
            message: "Matter not found",
            matter_id: args.matter_id,
        });
    }
}
