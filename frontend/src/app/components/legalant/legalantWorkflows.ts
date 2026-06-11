import type { Workflow } from "../shared/types";
import { INDIA_WORKFLOW_PROMPT_DEFS } from "../../../../../backend/src/lib/indiaWorkflowPrompts";

/** India-focused assistant workflows (powered by legalant_run_workflow). */
export const INDIA_ASSISTANT_WORKFLOWS: Workflow[] =
    INDIA_WORKFLOW_PROMPT_DEFS.map((def) => ({
        id: def.id,
        user_id: null,
        is_system: true,
        created_at: "",
        title: def.title,
        type: "assistant" as const,
        region: "India" as const,
        practice: def.practice,
        prompt_md: def.prompt_md,
        columns_config: null,
    }));

export const INDIA_WORKFLOW_IDS = new Set(
    INDIA_ASSISTANT_WORKFLOWS.map((w) => w.id),
);

/** @deprecated Use INDIA_ASSISTANT_WORKFLOWS */
export const LEGALANT_ASSISTANT_WORKFLOWS = INDIA_ASSISTANT_WORKFLOWS;

/** @deprecated Use INDIA_WORKFLOW_IDS */
export const LEGALANT_WORKFLOW_IDS = INDIA_WORKFLOW_IDS;
