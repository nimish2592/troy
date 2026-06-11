"use client";

import { useCallback, useState } from "react";
import { Scale } from "lucide-react";
import {
    searchIndianKanoon,
    type IndianKanoonSearchResult,
    TroyApiError,
} from "@/app/lib/mikeApi";
import { SearchBar, type LegalSearchFilters } from "@/app/components/legal/SearchBar";
import { SearchResults } from "@/app/components/legal/SearchResults";
import { DocumentViewer } from "@/app/components/legal/DocumentViewer";

export default function LegalSearchPage() {
    const [results, setResults] = useState<IndianKanoonSearchResult[]>([]);
    const [found, setFound] = useState(0);
    const [query, setQuery] = useState("");
    const [selected, setSelected] = useState<IndianKanoonSearchResult | null>(
        null,
    );
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const runSearch = useCallback(async (filters: LegalSearchFilters) => {
        setLoading(true);
        setError(null);
        setSelected(null);
        try {
            const response = await searchIndianKanoon({
                query: filters.query,
                doctypes: filters.doctypes || undefined,
            });
            setResults(response.results);
            setFound(response.found);
            setQuery(response.query);
            if (response.results[0]) {
                setSelected(response.results[0]);
            }
        } catch (err) {
            setResults([]);
            setFound(0);
            setError(
                err instanceof TroyApiError
                    ? err.message
                    : "Search failed. Please try again.",
            );
        } finally {
            setLoading(false);
        }
    }, []);

    return (
        <div className="flex h-full min-h-0 flex-col">
            <div className="mb-6">
                <div className="mb-2 flex items-center gap-2">
                    <Scale className="h-5 w-5 text-gray-700" />
                    <h1 className="font-serif text-2xl font-medium text-gray-900">
                        India Case Law
                    </h1>
                </div>
                <p className="text-sm text-gray-500">
                    Search judgments and orders from Indian Kanoon — Supreme
                    Court, High Courts, tribunals, and central acts.
                </p>
            </div>

            <div className="mb-4 rounded-2xl border border-white/70 bg-white/60 p-4 shadow-sm backdrop-blur-xl">
                <SearchBar loading={loading} onSearch={runSearch} />
            </div>

            {error && (
                <div className="mb-4 rounded-xl border border-red-200 bg-red-50/80 px-4 py-3 text-sm text-red-700">
                    {error}
                </div>
            )}

            <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-2">
                <div className="min-h-0 overflow-y-auto rounded-2xl border border-white/70 bg-white/60 p-4 shadow-sm backdrop-blur-xl">
                    <SearchResults
                        results={results}
                        found={found}
                        query={query}
                        loading={loading}
                        selectedId={selected?.id ?? null}
                        onSelect={setSelected}
                    />
                </div>
                <div className="min-h-[420px] lg:min-h-0">
                    <DocumentViewer result={selected} searchQuery={query} />
                </div>
            </div>
        </div>
    );
}
