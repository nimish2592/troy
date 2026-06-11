"use client";

import { useMemo, useState } from "react";
import { Loader2, Scale } from "lucide-react";
import type {
    Document,
    LegalAntResponse,
    LegalAntRouteResult,
    LegalAntWorkflow,
} from "@/app/components/shared/types";
import {
    TroyApiError,
    runLegalAntAuto,
    runLegalAntWorkflow,
    routeLegalAntRequest,
    type LegalAntEndpoint,
} from "@/app/lib/mikeApi";
import { LegalAntResultsPanel } from "./LegalAntResultsPanel";
import { DocIcon } from "../projects/ProjectPageParts";

const WORKFLOW_OPTIONS: Array<{
    value: LegalAntWorkflow | "auto";
    label: string;
    endpoint?: LegalAntEndpoint;
}> = [
    { value: "auto", label: "Auto-detect workflow" },
    { value: "contract_review", label: "Indian Contract Review", endpoint: "review" },
    { value: "legal_research", label: "Indian Legal Research", endpoint: "research" },
    { value: "redline", label: "Contract Redline Analysis", endpoint: "redline" },
    { value: "dd", label: "M&A Due Diligence", endpoint: "dd" },
    { value: "mca", label: "MCA Corporate Verification", endpoint: "mca" },
    { value: "translation", label: "Legal Translation", endpoint: "translate" },
    { value: "advisory", label: "Regulatory Advisory (RBI / SEBI / FEMA)", endpoint: "advisory" },
    { value: "litigation", label: "Litigation Support", endpoint: "litigation" },
    { value: "arbitration", label: "Arbitration", endpoint: "arbitration" },
];

export function ProjectLegalAntTab({
    matterId,
    docs,
}: {
    matterId: string;
    docs: Document[];
}) {
    const readyDocs = useMemo(
        () => docs.filter((doc) => doc.status === "ready"),
        [docs],
    );
    const [selectedDocIds, setSelectedDocIds] = useState<string[]>([]);
    const [userQuery, setUserQuery] = useState("");
    const [jurisdiction, setJurisdiction] = useState("India");
    const [workflowChoice, setWorkflowChoice] = useState<
        LegalAntWorkflow | "auto"
    >("auto");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [routePreview, setRoutePreview] = useState<LegalAntRouteResult | null>(
        null,
    );
    const [result, setResult] = useState<LegalAntResponse | null>(null);

    const allSelected =
        readyDocs.length > 0 &&
        selectedDocIds.length === readyDocs.length;

    async function handlePreviewRoute() {
        setError(null);
        setRoutePreview(null);
        try {
            const route = await routeLegalAntRequest({
                matter_id: matterId,
                document_ids: selectedDocIds,
                user_query: userQuery,
                jurisdiction,
            });
            setRoutePreview(route);
        } catch (err) {
            setError(formatError(err));
        }
    }

    async function handleRun() {
        setLoading(true);
        setError(null);
        setResult(null);
        setRoutePreview(null);

        const payload = {
            matter_id: matterId,
            document_ids: selectedDocIds,
            user_query: userQuery,
            jurisdiction,
        };

        try {
            if (workflowChoice === "auto") {
                const run = await runLegalAntAuto(payload);
                setRoutePreview(run.route);
                setResult(run.response);
                return;
            }

            const option = WORKFLOW_OPTIONS.find(
                (item) => item.value === workflowChoice,
            );
            if (!option?.endpoint) {
                throw new Error("Unsupported workflow selection");
            }

            const response = await runLegalAntWorkflow(option.endpoint, {
                ...payload,
                workflow_metadata: { workflow: workflowChoice },
            });
            setResult(response);
        } catch (err) {
            setError(formatError(err));
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
            <aside className="w-full shrink-0 border-b border-gray-200 bg-[#fcfcfd] p-4 lg:w-[360px] lg:border-b-0 lg:border-r">
                <div className="flex items-center gap-2">
                    <Scale className="h-5 w-5 text-gray-700" />
                    <div>
                        <h2 className="text-sm font-medium text-gray-900">
                            India Workflows
                        </h2>
                        <p className="text-xs text-gray-500">
                            Indian law — contract review, diligence, MCA,
                            redline, research, regulatory, litigation,
                            arbitration, and translation
                        </p>
                    </div>
                </div>

                <label className="mt-4 block text-xs font-medium text-gray-600">
                    Workflow
                    <select
                        value={workflowChoice}
                        onChange={(e) =>
                            setWorkflowChoice(
                                e.target.value as LegalAntWorkflow | "auto",
                            )
                        }
                        className="mt-1 w-full rounded-md border border-gray-200 bg-white px-2 py-1.5 text-sm"
                    >
                        {WORKFLOW_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </select>
                </label>

                <label className="mt-3 block text-xs font-medium text-gray-600">
                    Jurisdiction
                    <input
                        value={jurisdiction}
                        onChange={(e) => setJurisdiction(e.target.value)}
                        className="mt-1 w-full rounded-md border border-gray-200 bg-white px-2 py-1.5 text-sm"
                    />
                </label>

                <label className="mt-3 block text-xs font-medium text-gray-600">
                    Query
                    <textarea
                        value={userQuery}
                        onChange={(e) => setUserQuery(e.target.value)}
                        rows={4}
                        placeholder="e.g. Review indemnity and termination under Indian law"
                        className="mt-1 w-full rounded-md border border-gray-200 bg-white px-2 py-1.5 text-sm"
                    />
                </label>

                <div className="mt-3">
                    <div className="flex items-center justify-between text-xs font-medium text-gray-600">
                        <span>Documents</span>
                        {readyDocs.length > 0 && (
                            <button
                                type="button"
                                onClick={() =>
                                    setSelectedDocIds(
                                        allSelected
                                            ? []
                                            : readyDocs.map((doc) => doc.id),
                                    )
                                }
                                className="text-gray-500 hover:text-gray-800"
                            >
                                {allSelected ? "Clear" : "Select all"}
                            </button>
                        )}
                    </div>
                    <div className="mt-2 max-h-48 space-y-1 overflow-y-auto rounded-md border border-gray-200 bg-white p-2">
                        {readyDocs.length === 0 ? (
                            <p className="text-xs text-gray-400">
                                Upload ready documents to this matter first.
                            </p>
                        ) : (
                            readyDocs.map((doc) => (
                                <label
                                    key={doc.id}
                                    className="flex cursor-pointer items-center gap-2 rounded px-1 py-1 hover:bg-gray-50"
                                >
                                    <input
                                        type="checkbox"
                                        checked={selectedDocIds.includes(
                                            doc.id,
                                        )}
                                        onChange={() =>
                                            setSelectedDocIds((prev) =>
                                                prev.includes(doc.id)
                                                    ? prev.filter(
                                                          (id) =>
                                                              id !== doc.id,
                                                      )
                                                    : [...prev, doc.id],
                                            )
                                        }
                                        className="h-3 w-3 accent-black"
                                    />
                                    <DocIcon fileType={doc.file_type} />
                                    <span className="truncate text-xs text-gray-800">
                                        {doc.filename}
                                    </span>
                                </label>
                            ))
                        )}
                    </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={() => void handleRun()}
                        disabled={loading}
                        className="inline-flex items-center gap-1 rounded-full bg-gray-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-gray-700 disabled:opacity-50"
                    >
                        {loading && (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        )}
                        Run analysis
                    </button>
                    <button
                        type="button"
                        onClick={() => void handlePreviewRoute()}
                        disabled={loading || !userQuery.trim()}
                        className="rounded-full border border-gray-200 px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                    >
                        Preview routing
                    </button>
                </div>

                {routePreview && (
                    <div className="mt-3 rounded-md border border-gray-200 bg-white p-3 text-xs text-gray-600">
                        Routed to{" "}
                        <span className="font-medium text-gray-900">
                            {routePreview.workflow.replace(/_/g, " ")}
                        </span>{" "}
                        ({routePreview.method},{" "}
                        {Math.round(routePreview.confidence * 100)}%) —{" "}
                        {routePreview.reason}
                    </div>
                )}

                {error && (
                    <p className="mt-3 rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                        {error}
                    </p>
                )}
            </aside>

            <div className="min-h-0 flex-1 overflow-y-auto p-4">
                {!result ? (
                    <div className="flex h-full min-h-[280px] flex-col items-start justify-center py-12">
                        <Scale className="mb-3 h-8 w-8 text-gray-300" />
                        <p className="text-lg font-serif text-gray-900">
                            Workflow results
                        </p>
                        <p className="mt-1 max-w-md text-xs text-gray-400">
                            Select documents, describe your Indian legal task,
                            and run contract review, diligence, MCA checks,
                            litigation support, or translation workflows.
                        </p>
                    </div>
                ) : (
                    <LegalAntResultsPanel result={result} />
                )}
            </div>
        </div>
    );
}

function formatError(err: unknown): string {
    if (err instanceof TroyApiError) {
        return err.message;
    }
    if (err instanceof Error) {
        return err.message;
    }
    return "India workflow request failed";
}
