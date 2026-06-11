"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const COURT_OPTIONS = [
    { value: "", label: "All courts" },
    { value: "supremecourt", label: "Supreme Court" },
    { value: "judgments", label: "All judgments (SC, HC, District)" },
    { value: "highcourts", label: "High Courts" },
    { value: "tribunals", label: "Tribunals" },
    { value: "delhi", label: "Delhi HC" },
    { value: "bombay", label: "Bombay HC" },
    { value: "kolkata", label: "Calcutta HC" },
    { value: "chennai", label: "Madras HC" },
] as const;

export type LegalSearchFilters = {
    query: string;
    doctypes: string;
};

type SearchBarProps = {
    initialQuery?: string;
    initialDoctypes?: string;
    loading?: boolean;
    onSearch: (filters: LegalSearchFilters) => void;
};

export function SearchBar({
    initialQuery = "",
    initialDoctypes = "",
    loading = false,
    onSearch,
}: SearchBarProps) {
    const [query, setQuery] = useState(initialQuery);
    const [doctypes, setDoctypes] = useState(initialDoctypes);

    const handleSubmit = (event: React.FormEvent) => {
        event.preventDefault();
        const trimmed = query.trim();
        if (!trimmed || loading) return;
        onSearch({ query: trimmed, doctypes });
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-3">
            <div className="flex flex-col gap-2 sm:flex-row">
                <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <Input
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder='Search Indian case law, e.g. "motor accident compensation"'
                        className="pl-9 bg-white/70"
                        autoComplete="off"
                        spellCheck={false}
                        disabled={loading}
                    />
                </div>
                <select
                    value={doctypes}
                    onChange={(e) => setDoctypes(e.target.value)}
                    disabled={loading}
                    className={cn(
                        "h-9 rounded-md border border-input bg-white/70 px-3 text-sm",
                        "focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] outline-none",
                    )}
                    aria-label="Court filter"
                >
                    {COURT_OPTIONS.map((option) => (
                        <option key={option.value || "all"} value={option.value}>
                            {option.label}
                        </option>
                    ))}
                </select>
                <button
                    type="submit"
                    disabled={loading || !query.trim()}
                    className={cn(
                        "h-9 rounded-md px-4 text-sm font-medium transition-colors",
                        "bg-gray-900 text-white hover:bg-gray-800",
                        "disabled:cursor-not-allowed disabled:opacity-50",
                    )}
                >
                    {loading ? "Searching..." : "Search"}
                </button>
            </div>
            <p className="text-xs text-gray-500">
                Powered by Indian Kanoon. Results include Supreme Court, High
                Courts, tribunals, and central acts.
            </p>
        </form>
    );
}
