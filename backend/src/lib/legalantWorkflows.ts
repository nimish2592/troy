import { INDIA_WORKFLOW_PROMPT_DEFS } from "./indiaWorkflowPrompts";

/** India workflow prompts for read_workflow / workflow store. */
export const LEGALANT_BUILTIN_WORKFLOWS = INDIA_WORKFLOW_PROMPT_DEFS.map(
    ({ id, title, prompt_md }) => ({ id, title, prompt_md }),
);

export const LEGALANT_BUILTIN_IDS = new Set(
    LEGALANT_BUILTIN_WORKFLOWS.map((wf) => wf.id),
);
