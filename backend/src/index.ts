import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { chatRouter } from "./routes/chat";
import { projectsRouter } from "./routes/projects";
import { projectChatRouter } from "./routes/projectChat";
import { documentsRouter } from "./routes/documents";
import { tabularRouter } from "./routes/tabular";
import { workflowsRouter } from "./routes/workflows";
import { userRouter } from "./routes/user";
import { downloadsRouter } from "./routes/downloads";
import { caseLawRouter } from "./routes/caseLaw";
import { legalRouter } from "./routes/legal";
import { legalantRouter } from "./routes/legalant";
import { createServerSupabase } from "./lib/supabase";
import {
  isMissingSchemaError,
  SCHEMA_SETUP_HINT,
  schemaErrorDetail,
} from "./lib/dbErrors";
import {
  validateApiKeyEncryptionSecret,
  validateSupabaseServiceKey,
} from "./lib/supabaseConfig";

const app = express();
const PORT = process.env.PORT ?? 3001;
const isProduction = process.env.NODE_ENV === "production";

function envInt(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function minutes(value: number): number {
  return value * 60 * 1000;
}

function hours(value: number): number {
  return minutes(value * 60);
}

function makeLimiter(options: {
  windowMs: number;
  max: number;
  message?: string;
}) {
  return rateLimit({
    windowMs: options.windowMs,
    max: options.max,
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => req.method === "OPTIONS",
    message: {
      detail:
        options.message ?? "Too many requests. Please try again later.",
    },
  });
}

const generalLimiter = makeLimiter({
  windowMs: minutes(envInt("RATE_LIMIT_GENERAL_WINDOW_MINUTES", 15)),
  max: envInt("RATE_LIMIT_GENERAL_MAX", 300),
});

const chatLimiter = makeLimiter({
  windowMs: minutes(envInt("RATE_LIMIT_CHAT_WINDOW_MINUTES", 15)),
  max: envInt("RATE_LIMIT_CHAT_MAX", 30),
  message: "Too many chat requests. Please try again later.",
});

const chatCreateLimiter = makeLimiter({
  windowMs: minutes(envInt("RATE_LIMIT_CHAT_CREATE_WINDOW_MINUTES", 15)),
  max: envInt("RATE_LIMIT_CHAT_CREATE_MAX", 60),
});

const uploadLimiter = makeLimiter({
  windowMs: hours(envInt("RATE_LIMIT_UPLOAD_WINDOW_HOURS", 1)),
  max: envInt("RATE_LIMIT_UPLOAD_MAX", 50),
  message: "Too many upload requests. Please try again later.",
});

const exportLimiter = makeLimiter({
  windowMs: hours(envInt("RATE_LIMIT_EXPORT_WINDOW_HOURS", 1)),
  max: envInt("RATE_LIMIT_EXPORT_MAX", 10),
  message: "Too many export requests. Please try again later.",
});

const dataDeleteLimiter = makeLimiter({
  windowMs: hours(envInt("RATE_LIMIT_DATA_DELETE_WINDOW_HOURS", 1)),
  max: envInt("RATE_LIMIT_DATA_DELETE_MAX", 20),
  message: "Too many data deletion requests. Please try again later.",
});

function jsonLimitForPath(path: string): string {
  return "50mb";
}

app.disable("x-powered-by");
app.set("trust proxy", envInt("TRUST_PROXY_HOPS", 1));

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'none'"],
        baseUri: ["'none'"],
        frameAncestors: ["'none'"],
      },
    },
    crossOriginEmbedderPolicy: false,
    hsts: isProduction
      ? {
          maxAge: 15552000,
          includeSubDomains: true,
        }
      : false,
    referrerPolicy: { policy: "no-referrer" },
  }),
);

app.use(
  cors({
    origin: process.env.FRONTEND_URL ?? "http://localhost:3000",
    credentials: true,
  }),
);

app.use(generalLimiter);

app.post("/chat", chatLimiter);
app.post("/projects/:projectId/chat", chatLimiter);
app.post("/tabular-review/:reviewId/chat", chatLimiter);
app.post("/tabular-review/:reviewId/generate", chatLimiter);
app.post("/chat/create", chatCreateLimiter);
app.post("/chat/:chatId/generate-title", chatCreateLimiter);
app.post("/single-documents", uploadLimiter);
app.post("/single-documents/:documentId/versions", uploadLimiter);
app.post("/projects/:projectId/documents", uploadLimiter);
app.post("/api/legalant/review", chatLimiter);
app.post("/api/legalant/research", chatLimiter);
app.post("/api/legalant/redline", chatLimiter);
app.post("/api/legalant/dd", chatLimiter);
app.post("/api/legalant/mca", chatLimiter);
app.post("/api/legalant/translate", chatLimiter);
app.post("/api/legalant/advisory", chatLimiter);
app.post("/api/legalant/litigation", chatLimiter);
app.post("/api/legalant/arbitration", chatLimiter);
app.post("/api/legalant/run", chatLimiter);
app.post("/api/legalant/route", chatLimiter);
app.post("/api/legal/search", chatLimiter);
app.get("/user/export", exportLimiter);
app.get("/user/chats/export", exportLimiter);
app.get("/user/tabular-reviews/export", exportLimiter);
app.delete("/user/account", dataDeleteLimiter);
app.delete("/user/chats", dataDeleteLimiter);
app.delete("/user/projects", dataDeleteLimiter);
app.delete("/user/tabular-reviews", dataDeleteLimiter);

app.use((req, res, next) =>
  express.json({ limit: jsonLimitForPath(req.path) })(req, res, next),
);

app.use("/chat", chatRouter);
app.use("/projects", projectsRouter);
app.use("/projects/:projectId/chat", projectChatRouter);
app.use("/single-documents", documentsRouter);
app.use("/tabular-review", tabularRouter);
app.use("/workflows", workflowsRouter);
app.use("/user", userRouter);
app.use("/users", userRouter);
app.use("/download", downloadsRouter);
app.use("/case-law", caseLawRouter);
app.use("/api/legal", legalRouter);
app.use("/api/legalant", legalantRouter);

app.get("/health", async (_req, res) => {
  const supabaseKeyError = validateSupabaseServiceKey(
    process.env.SUPABASE_SECRET_KEY,
  );
  if (supabaseKeyError) {
    return res.status(503).json({
      ok: false,
      schema: "misconfigured",
      detail: supabaseKeyError,
    });
  }

  const encryptionError = validateApiKeyEncryptionSecret(
    process.env.USER_API_KEYS_ENCRYPTION_SECRET,
  );
  if (encryptionError) {
    return res.status(503).json({
      ok: false,
      schema: "misconfigured",
      detail: encryptionError,
    });
  }

  try {
    const db = createServerSupabase();
    const { error: profileError } = await db
      .from("user_profiles")
      .select("user_id")
      .limit(1);
    if (profileError && isMissingSchemaError(profileError)) {
      return res.status(503).json({
        ok: false,
        schema: "missing",
        detail: SCHEMA_SETUP_HINT,
      });
    }

    const { error: apiKeyTableError } = await db
      .from("user_api_keys")
      .select("user_id")
      .limit(1);
    if (apiKeyTableError && isMissingSchemaError(apiKeyTableError)) {
      return res.status(503).json({
        ok: false,
        schema: "missing",
        detail: SCHEMA_SETUP_HINT,
      });
    }
  } catch (err) {
    return res.status(503).json({
      ok: false,
      schema: "misconfigured",
      detail: schemaErrorDetail(err),
    });
  }

  res.json({ ok: true, schema: "ready" });
});

app.use(
  (
    err: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    console.error("[backend] unhandled route error", err);
    if (res.headersSent) return;
    res.status(500).json({ detail: schemaErrorDetail(err) });
  },
);

async function warnIfMisconfigured() {
  const supabaseKeyError = validateSupabaseServiceKey(
    process.env.SUPABASE_SECRET_KEY,
  );
  if (supabaseKeyError) {
    console.error(`\n[backend] ${supabaseKeyError}\n`);
    return;
  }

  const encryptionError = validateApiKeyEncryptionSecret(
    process.env.USER_API_KEYS_ENCRYPTION_SECRET,
  );
  if (encryptionError) {
    console.error(`\n[backend] ${encryptionError}\n`);
    return;
  }

  try {
    const db = createServerSupabase();
    const { error } = await db.from("user_profiles").select("user_id").limit(1);
    if (error && isMissingSchemaError(error)) {
      console.error(
        "\n[backend] DATABASE SCHEMA NOT APPLIED\n" +
          "  Run backend/schema.sql in your Supabase SQL Editor, then restart.\n" +
          "  See README.md → Database Setup\n",
      );
    }
  } catch (err) {
    console.error("[backend] startup configuration error:", schemaErrorDetail(err));
  }
}

app.listen(PORT, () => {
  console.log(`Troy backend running on port ${PORT}`);
  void warnIfMisconfigured();
});
