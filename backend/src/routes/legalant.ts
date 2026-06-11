import { Router, type NextFunction, type Request, type Response } from "express";
import { requireAuth } from "../middleware/auth";
import { createServerSupabase } from "../lib/supabase";
import { getUserModelSettings } from "../lib/userSettings";
import { safeErrorLog } from "../lib/safeError";
import {
    classifyLegalAntRequest,
    executeLegalAntWorkflow,
    routeAndExecuteLegalAnt,
} from "../lib/legalant/orchestrator";
import {
    assertValidWorkflow,
    parseWorkflowRequest,
} from "../lib/legalant/schemas";
import { isLegalAntError, WORKFLOW_ENDPOINT_MAP } from "../lib/legalant/errors";
import type { LegalAntWorkflow } from "../lib/legalant/types";

export const legalantRouter = Router();

legalantRouter.use(requireAuth);

type AsyncRoute = (req: Request, res: Response) => Promise<void>;

function asyncRoute(handler: AsyncRoute) {
    return (req: Request, res: Response, next: NextFunction) => {
        void handler(req, res).catch(next);
    };
}

function handleLegalAntError(res: Response, err: unknown): void {
    if (isLegalAntError(err)) {
        res.status(err.status).json(err.toJSON());
        return;
    }
    console.error("[legalant] unexpected error", safeErrorLog(err));
    res.status(500).json({
        code: "MODEL_FAILURE",
        detail: err instanceof Error ? err.message : "Unexpected LegalAnt error",
    });
}

async function runWorkflowEndpoint(
    req: Request,
    res: Response,
    endpointKey: string,
): Promise<void> {
    const workflowKey = WORKFLOW_ENDPOINT_MAP[endpointKey];
    if (!workflowKey) {
        res.status(404).json({ detail: "Unknown LegalAnt endpoint" });
        return;
    }

    const workflow = assertValidWorkflow(workflowKey);
    const userId = String(res.locals.userId ?? "");
    const userEmail = (res.locals.userEmail as string | null) ?? null;
    const db = createServerSupabase();
    const settings = await getUserModelSettings(userId, db);

    try {
        const request = parseWorkflowRequest(req.body);
        const response = await executeLegalAntWorkflow({
            workflow,
            request,
            userId,
            userEmail,
            db,
            apiKeys: settings.api_keys,
        });
        res.json(response);
    } catch (err) {
        handleLegalAntError(res, err);
    }
}

for (const endpoint of [
    "review",
    "research",
    "redline",
    "dd",
    "mca",
    "translate",
    "advisory",
    "litigation",
    "arbitration",
] as const) {
    legalantRouter.post(
        `/${endpoint}`,
        asyncRoute((req, res) => runWorkflowEndpoint(req, res, endpoint)),
    );
}

legalantRouter.post(
    "/route",
    asyncRoute(async (req, res) => {
        const userId = String(res.locals.userId ?? "");
        const userEmail = (res.locals.userEmail as string | null) ?? null;
        const db = createServerSupabase();
        const settings = await getUserModelSettings(userId, db);

        try {
            const { request, route } = await classifyLegalAntRequest({
                body: req.body,
                userId,
                userEmail,
                db,
                apiKeys: settings.api_keys,
            });
            res.json({ matter_id: request.matter_id, ...route });
        } catch (err) {
            handleLegalAntError(res, err);
        }
    }),
);

legalantRouter.post(
    "/run",
    asyncRoute(async (req, res) => {
        const userId = String(res.locals.userId ?? "");
        const userEmail = (res.locals.userEmail as string | null) ?? null;
        const db = createServerSupabase();
        const settings = await getUserModelSettings(userId, db);

        try {
            const request = parseWorkflowRequest(req.body);
            const explicit = req.body?.workflow;
            if (typeof explicit === "string") {
                const workflow = assertValidWorkflow(explicit);
                const response = await executeLegalAntWorkflow({
                    workflow,
                    request,
                    userId,
                    userEmail,
                    db,
                    apiKeys: settings.api_keys,
                });
                res.json({
                    route: {
                        workflow,
                        confidence: 1,
                        method: "deterministic",
                        reason: "Explicit workflow in request body",
                    },
                    response,
                });
                return;
            }

            const result = await routeAndExecuteLegalAnt({
                request,
                userId,
                userEmail,
                db,
                apiKeys: settings.api_keys,
            });
            res.json(result);
        } catch (err) {
            handleLegalAntError(res, err);
        }
    }),
);

legalantRouter.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) {
        next(err);
        return;
    }
    handleLegalAntError(res, err);
});

export type { LegalAntWorkflow };
