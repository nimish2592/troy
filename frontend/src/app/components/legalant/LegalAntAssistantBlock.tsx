"use client";

import { useState } from "react";
import { ChevronDown, Scale } from "lucide-react";
import type { LegalAntResponse } from "@/app/components/shared/types";
import { LegalAntResultsPanel } from "./LegalAntResultsPanel";
import { cn } from "@/lib/utils";

export function LegalAntAssistantBlock({
    workflow,
    agentId,
    summary,
    findingCount = 0,
    redFlagCount = 0,
    modelUsed,
    response,
    error,
    isStreaming,
    showConnector,
}: {
    workflow: string;
    agentId?: string;
    summary?: string;
    findingCount?: number;
    redFlagCount?: number;
    modelUsed?: string;
    response?: LegalAntResponse;
    error?: string;
    isStreaming?: boolean;
    showConnector?: boolean;
}) {
    const [expanded, setExpanded] = useState(false);
    const label = isStreaming
        ? "Running India workflow"
        : error
          ? "India workflow failed"
          : "India workflow complete";

    const detailParts: string[] = [];
    if (!isStreaming && !error) {
        detailParts.push(workflow.replace(/_/g, " "));
        if (agentId) detailParts.push(agentId);
        if (findingCount > 0) {
            detailParts.push(
                `${findingCount} ${findingCount === 1 ? "issue" : "issues"}`,
            );
        }
        if (redFlagCount > 0) {
            detailParts.push(
                `${redFlagCount} red ${redFlagCount === 1 ? "flag" : "flags"}`,
            );
        }
    } else if (error) {
        detailParts.push(error);
    }

    return (
        <div className="relative flex gap-3 pb-3">
            {showConnector && (
                <div className="absolute left-[11px] top-6 bottom-0 w-px bg-gray-200" />
            )}
            <div className="relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-gray-200 bg-white">
                <Scale className="h-3.5 w-3.5 text-indigo-700" />
            </div>
            <div className="min-w-0 flex-1 pt-0.5">
                <button
                    type="button"
                    onClick={() => response && setExpanded((v) => !v)}
                    disabled={!response}
                    className={cn(
                        "flex w-full items-start justify-between gap-2 text-left",
                        response && "cursor-pointer",
                    )}
                >
                    <div>
                        <p className="text-sm font-medium text-gray-900">
                            {label}
                        </p>
                        {detailParts.length > 0 && (
                            <p className="mt-0.5 text-xs text-gray-500">
                                {detailParts.join(" · ")}
                            </p>
                        )}
                        {!isStreaming && !error && summary && !expanded && (
                            <p className="mt-1 line-clamp-2 text-xs text-gray-600">
                                {summary}
                            </p>
                        )}
                        {modelUsed && !expanded && (
                            <p className="mt-1 text-[11px] text-gray-400">
                                {modelUsed}
                            </p>
                        )}
                    </div>
                    {response && (
                        <ChevronDown
                            className={cn(
                                "mt-0.5 h-4 w-4 shrink-0 text-gray-400 transition-transform",
                                expanded && "rotate-180",
                            )}
                        />
                    )}
                </button>
                {expanded && response && (
                    <div className="mt-3">
                        <LegalAntResultsPanel result={response} />
                    </div>
                )}
            </div>
        </div>
    );
}
