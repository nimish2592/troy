"use client";

import { Download } from "lucide-react";
import type {
    LegalAntFinding,
    LegalAntResponse,
} from "@/app/components/shared/types";
import { cn } from "@/lib/utils";

const SEVERITY_STYLES: Record<
    LegalAntFinding["severity"],
    { badge: string; dot: string }
> = {
    low: { badge: "bg-gray-100 text-gray-700", dot: "bg-gray-400" },
    medium: { badge: "bg-amber-50 text-amber-800", dot: "bg-amber-500" },
    high: { badge: "bg-orange-50 text-orange-800", dot: "bg-orange-500" },
    critical: { badge: "bg-red-50 text-red-800", dot: "bg-red-600" },
};

function downloadJson(response: LegalAntResponse) {
    const blob = new Blob([JSON.stringify(response, null, 2)], {
        type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `legalant-${response.workflow}-${response.matter_id}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
}

export function LegalAntResultsPanel({
    result,
    className,
}: {
    result: LegalAntResponse;
    className?: string;
}) {
    return (
        <div className={cn("flex flex-col gap-4", className)}>
            <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                    <div>
                        <p className="text-xs uppercase tracking-wide text-gray-400">
                            Summary
                        </p>
                        <p className="mt-1 text-sm text-gray-900 leading-relaxed">
                            {result.summary}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => downloadJson(result)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-full border border-gray-200 px-2.5 py-1 text-xs text-gray-700 hover:bg-gray-50"
                    >
                        <Download className="h-3.5 w-3.5" />
                        Export
                    </button>
                </div>
                <div className="mt-3 flex flex-wrap gap-2 text-xs text-gray-500">
                    <span className="rounded-full bg-gray-100 px-2 py-0.5">
                        {result.workflow.replace(/_/g, " ")}
                    </span>
                    <span
                        className="rounded-full bg-indigo-50 px-2 py-0.5 text-indigo-800"
                        title="Workflow agent and model"
                    >
                        {result.model_used}
                    </span>
                </div>
            </div>

            {result.red_flags.length > 0 && (
                <section className="rounded-lg border border-red-200 bg-red-50/60 p-4">
                    <h3 className="text-sm font-medium text-red-900">
                        Red flags
                    </h3>
                    <ul className="mt-2 space-y-1 text-sm text-red-800 list-disc pl-5">
                        {result.red_flags.map((flag) => (
                            <li key={flag}>{flag}</li>
                        ))}
                    </ul>
                </section>
            )}

            {result.findings.length > 0 && (
                <section className="space-y-3">
                    <h3 className="text-sm font-medium text-gray-900">
                        Issues ({result.findings.length})
                    </h3>
                    {result.findings.map((finding, index) => (
                        <FindingCard
                            key={`${finding.issue}-${index}`}
                            finding={finding}
                        />
                    ))}
                </section>
            )}

            {result.next_actions.length > 0 && (
                <section className="rounded-lg border border-gray-200 bg-white p-4">
                    <h3 className="text-sm font-medium text-gray-900">
                        Next actions
                    </h3>
                    <ul className="mt-2 space-y-1 text-sm text-gray-700 list-disc pl-5">
                        {result.next_actions.map((action) => (
                            <li key={action}>{action}</li>
                        ))}
                    </ul>
                </section>
            )}

            {result.source_docs.length > 0 && (
                <section className="rounded-lg border border-gray-200 bg-white p-4">
                    <h3 className="text-sm font-medium text-gray-900">
                        Source documents
                    </h3>
                    <ul className="mt-2 space-y-1 text-sm text-gray-600">
                        {result.source_docs.map((doc) => (
                            <li key={doc.document_id}>
                                {doc.filename}{" "}
                                <span className="text-gray-400">
                                    ({doc.document_id.slice(0, 8)}…)
                                </span>
                            </li>
                        ))}
                    </ul>
                </section>
            )}
        </div>
    );
}

function FindingCard({ finding }: { finding: LegalAntFinding }) {
    const styles = SEVERITY_STYLES[finding.severity];
    return (
        <article className="rounded-lg border border-gray-200 bg-white p-4">
            <div className="flex items-center gap-2">
                <span
                    className={cn("h-2 w-2 rounded-full", styles.dot)}
                    aria-hidden
                />
                <span
                    className={cn(
                        "rounded-full px-2 py-0.5 text-[11px] font-medium uppercase",
                        styles.badge,
                    )}
                >
                    {finding.severity}
                </span>
                <span className="text-xs text-gray-400">
                    {Math.round(finding.confidence * 100)}% confidence
                </span>
            </div>
            <h4 className="mt-2 text-sm font-medium text-gray-900">
                {finding.issue}
            </h4>
            {finding.why_it_matters && (
                <p className="mt-1 text-sm text-gray-600">
                    {finding.why_it_matters}
                </p>
            )}
            {finding.suggested_change && (
                <div className="mt-3 rounded-md bg-gray-50 p-3 text-sm text-gray-800">
                    <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                        Suggested change
                    </p>
                    <p className="mt-1">{finding.suggested_change}</p>
                </div>
            )}
            {finding.citation && (
                <p className="mt-2 text-xs text-gray-500">
                    Citation: {finding.citation}
                </p>
            )}
        </article>
    );
}
