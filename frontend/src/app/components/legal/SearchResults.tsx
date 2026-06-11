"use client";

import DOMPurify from "dompurify";
import { ExternalLink, FileText } from "lucide-react";
import type { IndianKanoonSearchResult } from "@/app/lib/mikeApi";
import { cn } from "@/lib/utils";

type SearchResultsProps = {
    results: IndianKanoonSearchResult[];
    found: number;
    query: string;
    loading?: boolean;
    selectedId?: number | null;
    onSelect: (result: IndianKanoonSearchResult) => void;
};

function formatDocSize(size: number | null): string | null {
    if (!size || size <= 0) return null;
    if (size < 1000) return `${size} chars`;
    return `${Math.round(size / 1000)}k chars`;
}

export function SearchResults({
    results,
    found,
    query,
    loading = false,
    selectedId = null,
    onSelect,
}: SearchResultsProps) {
    if (loading) {
        return (
            <div className="space-y-3 py-6">
                {[1, 2, 3].map((i) => (
                    <div
                        key={i}
                        className="h-24 animate-pulse rounded-xl bg-gray-100/80"
                    />
                ))}
            </div>
        );
    }

    if (!results.length) {
        return (
            <div className="py-12 text-center text-sm text-gray-500">
                {query
                    ? "No results found. Try different keywords or a broader court filter."
                    : "Enter a query to search Indian case law."}
            </div>
        );
    }

    return (
        <div className="space-y-4">
            <p className="text-sm text-gray-600">
                <span className="font-medium text-gray-900">{found.toLocaleString()}</span>{" "}
                results for &ldquo;{query}&rdquo;
            </p>
            <div className="space-y-2">
                {results.map((result) => {
                    const isSelected = selectedId === result.id;
                    const docSizeLabel = formatDocSize(result.docSize);
                    return (
                        <button
                            key={result.id}
                            type="button"
                            onClick={() => onSelect(result)}
                            className={cn(
                                "w-full rounded-xl border px-4 py-3 text-left transition-colors",
                                isSelected
                                    ? "border-gray-400 bg-gray-100/80"
                                    : "border-gray-200/80 bg-white/60 hover:border-gray-300 hover:bg-white/90",
                            )}
                        >
                            <div className="flex items-start gap-3">
                                <FileText className="mt-0.5 h-4 w-4 shrink-0 text-gray-500" />
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h3 className="text-sm font-medium text-gray-900">
                                            {result.title}
                                        </h3>
                                        <a
                                            href={`https://indiankanoon.org/doc/${result.id}/`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            onClick={(e) => e.stopPropagation()}
                                            className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-800"
                                            title="Open on Indian Kanoon"
                                        >
                                            <ExternalLink className="h-3 w-3" />
                                        </a>
                                    </div>
                                    {result.headline && (
                                        <p
                                            className="mt-1 line-clamp-2 text-sm text-gray-600"
                                            dangerouslySetInnerHTML={{
                                                __html: DOMPurify.sanitize(
                                                    result.headline,
                                                    {
                                                        ALLOWED_TAGS: ["b", "em", "i", "strong", "span"],
                                                        ALLOWED_ATTR: ["class"],
                                                    },
                                                ),
                                            }}
                                        />
                                    )}
                                    <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-gray-500">
                                        {result.court && (
                                            <span>{result.court}</span>
                                        )}
                                        {result.publishDate && (
                                            <span>{result.publishDate}</span>
                                        )}
                                        {docSizeLabel && (
                                            <span>{docSizeLabel}</span>
                                        )}
                                        {result.citations.length > 0 && (
                                            <span>
                                                {result.citations.length} citation
                                                {result.citations.length === 1
                                                    ? ""
                                                    : "s"}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
