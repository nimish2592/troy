import fs from "node:fs";
import path from "node:path";
import type { LegalAntWorkflow } from "./types";

/** Maps Troy workflow IDs to LegalAnt agent/orchestrator files. */
export const WORKFLOW_AGENT_MAP: Record<
    LegalAntWorkflow,
    { agent: string; orchestrator?: string }
> = {
    contract_review: { agent: "document-review-agent.md" },
    legal_research: { agent: "legal-research-agent.md" },
    redline: { agent: "redline-analysis-agent.md" },
    dd: { agent: "due-diligence-orchestrator.md", orchestrator: "lexis.md" },
    mca: { agent: "mca-documents-agent.md" },
    translation: { agent: "translation-agent.md" },
    advisory: { agent: "advisory-orchestrator.md", orchestrator: "lexis.md" },
    litigation: { agent: "litigation-orchestrator.md", orchestrator: "lexis.md" },
    arbitration: { agent: "arbitration-orchestrator.md", orchestrator: "lexis.md" },
};

const SKILL_FILES = [
    "universal-standards/SKILL.md",
    "contract-basics/SKILL.md",
    "indian-law-defaults/SKILL.md",
];

export interface LegalAntAgentBundle {
    workflow: LegalAntWorkflow;
    agent_id: string;
    orchestrator_id: string | null;
    agent_prompt: string;
    skills_prompt: string;
    source: "legalant-repo" | "fallback";
    repo_root: string | null;
}

function stripFrontmatter(markdown: string): string {
    if (!markdown.startsWith("---")) return markdown;
    const end = markdown.indexOf("---", 3);
    if (end < 0) return markdown;
    return markdown.slice(end + 3).trim();
}

function readIfExists(filePath: string): string | null {
    try {
        return fs.readFileSync(filePath, "utf8");
    } catch {
        return null;
    }
}

function resolveAssetRoots(candidate: string): {
    agentsDir: string;
    skillsDir: string;
} | null {
    const flatAgents = path.join(candidate, "agents");
    const flatSkills = path.join(candidate, "skills");
    if (fs.existsSync(flatAgents)) {
        return { agentsDir: flatAgents, skillsDir: flatSkills };
    }

    const nestedAgents = path.join(candidate, "legalant", "agents");
    const nestedSkills = path.join(candidate, "legalant", "skills");
    if (fs.existsSync(nestedAgents)) {
        return { agentsDir: nestedAgents, skillsDir: nestedSkills };
    }

    return null;
}

export function resolveLegalAntRepoRoot(): string | null {
    const configured = process.env.LEGALANT_REPO_PATH?.trim();
    const candidates = [
        configured,
        path.resolve(process.cwd(), "../legalant"),
        path.resolve(process.cwd(), "legalant"),
        path.resolve(__dirname, "../../../../legalant"),
        path.resolve(__dirname, "../../../../../legalant"),
    ].filter((value): value is string => Boolean(value));

    for (const candidate of candidates) {
        if (resolveAssetRoots(candidate)) {
            return candidate;
        }
    }
    return null;
}

function assetPaths(repoRoot: string) {
    const roots = resolveAssetRoots(repoRoot);
    if (!roots) {
        throw new Error(`Invalid LegalAnt asset root: ${repoRoot}`);
    }
    return roots;
}

export function loadLegalAntAgentBundle(
    workflow: LegalAntWorkflow,
): LegalAntAgentBundle {
    const repoRoot = resolveLegalAntRepoRoot();
    const mapping = WORKFLOW_AGENT_MAP[workflow];
    const agentId = mapping.agent.replace(/\.md$/, "");

    if (!repoRoot) {
        return {
            workflow,
            agent_id: agentId,
            orchestrator_id: mapping.orchestrator?.replace(/\.md$/, "") ?? null,
            agent_prompt: "",
            skills_prompt: "",
            source: "fallback",
            repo_root: null,
        };
    }

    const { agentsDir, skillsDir } = assetPaths(repoRoot);
    const agentPath = path.join(agentsDir, mapping.agent);
    const agentRaw = readIfExists(agentPath) ?? "";
    const agent_prompt = stripFrontmatter(agentRaw);

    let orchestrator_id: string | null = null;
    if (mapping.orchestrator) {
        orchestrator_id = mapping.orchestrator.replace(/\.md$/, "");
    }

    const skillParts: string[] = [];
    for (const skillRel of SKILL_FILES) {
        const skillPath = path.join(skillsDir, skillRel);
        const raw = readIfExists(skillPath);
        if (raw) {
            skillParts.push(
                `--- Skill: ${skillRel} ---\n${stripFrontmatter(raw)}`,
            );
        }
    }

    return {
        workflow,
        agent_id: agentId,
        orchestrator_id,
        agent_prompt,
        skills_prompt: skillParts.join("\n\n"),
        source: agent_prompt ? "legalant-repo" : "fallback",
        repo_root: repoRoot,
    };
}

export function formatLegalAntModelUsed(args: {
    agent_id: string;
    llm_model: string;
    source: LegalAntAgentBundle["source"];
}): string {
    const prefix =
        args.source === "legalant-repo"
            ? `legalant:${args.agent_id}`
            : `legalant:fallback-${args.agent_id}`;
    return `${prefix}@${args.llm_model}`;
}
