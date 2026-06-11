import { BUILT_IN_WORKFLOWS, BUILT_IN_IDS } from "./builtinWorkflows";
import {
    INDIA_ASSISTANT_WORKFLOWS,
    INDIA_WORKFLOW_IDS,
} from "../legalant/legalantWorkflows";
import type { Workflow } from "../shared/types";

/** US-focused built-in workflows (CourtListener, US deal templates, etc.). */
export const US_BUILTIN_WORKFLOWS: Workflow[] = BUILT_IN_WORKFLOWS.map(
    (wf) => ({
        ...wf,
        region: "United States" as const,
    }),
);

/** Built-in workflows across India and United States jurisdictions. */
export const ALL_BUILTIN_WORKFLOWS: Workflow[] = [
    ...INDIA_ASSISTANT_WORKFLOWS,
    ...US_BUILTIN_WORKFLOWS,
];

export const ALL_BUILTIN_IDS = new Set([
    ...INDIA_WORKFLOW_IDS,
    ...BUILT_IN_IDS,
]);

export const US_WORKFLOW_IDS = new Set(BUILT_IN_IDS);

export function isBuiltinWorkflowId(id: string): boolean {
    return ALL_BUILTIN_IDS.has(id);
}

export function findBuiltinWorkflow(id: string): Workflow | undefined {
    return ALL_BUILTIN_WORKFLOWS.find((wf) => wf.id === id);
}

export function workflowRegion(
    wf: Workflow,
): "India" | "United States" | null {
    if (wf.region) return wf.region;
    if (INDIA_WORKFLOW_IDS.has(wf.id)) return "India";
    if (BUILT_IN_IDS.has(wf.id)) return "United States";
    return null;
}
