"use client";

import { useEffect, useMemo, useState } from "react";
import DOMPurify from "dompurify";
import { ExternalLink, Loader2 } from "lucide-react";
import {
    getIndianKanoonDocument,
    getIndianKanoonDocumentMetadata,
    type IndianKanoonDocument,
    type IndianKanoonDocumentMetadata,
    type IndianKanoonSearchResult,
    TroyApiError,
} from "@/app/lib/mikeApi";
import { cn } from "@/lib/utils";

const DOCUMENT_SANITIZER_CONFIG = {
    ALLOWED_TAGS: [
        "a",
        "blockquote",
        "br",
        "code",
        "div",
        "em",
        "h1",
        "h2",
        "h3",
        "h4",
        "h5",
        "h6",
        "i",
        "li",
        "ol",
        "p",
        "pre",
        "small",
        "span",
        "strong",
        "sub",
        "sup",
        "table",
        "tbody",
        "td",
        "th",
        "thead",
        "tr",
        "u",
        "ul",
    ],
    ALLOWED_ATTR: ["class", "href", "id", "colspan", "rowspan", "title"],
    ALLOW_DATA_ATTR: false,
    FORBID_ATTR: ["style", "onclick", "onerror"],
    ALLOWED_URI_REGEXP: /^(?:https:\/\/indiankanoon\.org\/|#)/i,
};

type DocumentViewerProps = {
    result: IndianKanoonSearchResult | null;
    searchQuery?: string;
};

export function DocumentViewer({ result, searchQuery }: DocumentViewerProps) {
    const [document, setDocument] = useState<IndianKanoonDocument | null>(null);
    const [metadata, setMetadata] =
        useState<IndianKanoonDocumentMetadata | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!result) {
            setDocument(null);
            setMetadata(null);
            setError(null);
            return;
        }

        let cancelled = false;
        setLoading(true);
        setError(null);
        setDocument(null);
        setMetadata(null);

        void Promise.all([
            getIndianKanoonDocument(result.id),
            getIndianKanoonDocumentMetadata(result.id),
        ])
            .then(([doc, meta]) => {
                if (cancelled) return;
                setDocument(doc);
                setMetadata(meta);
            })
            .catch((err) => {
                if (cancelled) return;
                setError(
                    err instanceof TroyApiError
                        ? err.message
                        : "Failed to load document.",
                );
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [result?.id]);

    const sanitizedHtml = useMemo(() => {
        if (!document?.html) return "";
        return DOMPurify.sanitize(
            document.html,
            DOCUMENT_SANITIZER_CONFIG,
        );
    }, [document?.html]);

    if (!result) {
        return (
            <div className="flex h-full min-h-[320px] items-center justify-center rounded-xl border border-dashed border-gray-200 bg-white/40 p-8 text-sm text-gray-500">
                Select a result to view the full judgment.
            </div>
        );
    }

    if (loading) {
        return (
            <div className="flex h-full min-h-[320px] items-center justify-center rounded-xl border border-gray-200 bg-white/60">
                <Loader2 className="h-5 w-5 animate-spin text-gray-500" />
            </div>
        );
    }

    if (error) {
        return (
            <div className="rounded-xl border border-red-200 bg-red-50/80 p-4 text-sm text-red-700">
                {error}
            </div>
        );
    }

    return (
        <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-xl border border-gray-200 bg-white/70">
            <div className="border-b border-gray-200 px-4 py-3">
                <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                        <h2 className="font-serif text-lg font-medium text-gray-900">
                            {document?.title ?? result.title}
                        </h2>
                        <div className="mt-1 flex flex-wrap gap-x-3 text-xs text-gray-500">
                            {(metadata?.court ?? result.court) && (
                                <span>{metadata?.court ?? result.court}</span>
                            )}
                            {(metadata?.publishDate ?? result.publishDate) && (
                                <span>
                                    {metadata?.publishDate ?? result.publishDate}
                                </span>
                            )}
                            {metadata?.author && (
                                <span>Author: {metadata.author}</span>
                            )}
                            {metadata?.bench && (
                                <span>Bench: {metadata.bench}</span>
                            )}
                        </div>
                        {searchQuery && (
                            <p className="mt-2 text-xs text-gray-500">
                                Opened from search: &ldquo;{searchQuery}&rdquo;
                            </p>
                        )}
                    </div>
                    <a
                        href={document?.url ?? result.id ? `https://indiankanoon.org/doc/${result.id}/` : "#"}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={cn(
                            "inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-xs",
                            "text-gray-600 hover:bg-gray-100 hover:text-gray-900",
                        )}
                    >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Indian Kanoon
                    </a>
                </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
                {sanitizedHtml ? (
                    <article
                        className="prose prose-sm max-w-none text-gray-800 [&_a]:text-indigo-700"
                        dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
                    />
                ) : (
                    <p className="text-sm text-gray-500">
                        No document body returned.
                    </p>
                )}

                {document && document.citations.length > 0 && (
                    <section className="mt-8 border-t border-gray-200 pt-4">
                        <h3 className="text-sm font-medium text-gray-900">
                            Cites
                        </h3>
                        <ul className="mt-2 space-y-1 text-sm text-gray-600">
                            {document.citations.slice(0, 10).map((cite, i) => (
                                <li key={`cite-${i}`}>
                                    {cite.title ?? cite.citation ?? "Citation"}
                                </li>
                            ))}
                        </ul>
                    </section>
                )}
            </div>
        </div>
    );
}
