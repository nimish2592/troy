# LegalAnt Integration

LegalAnt is an India-specific legal workflow engine integrated with Troy. Troy remains the workspace layer (auth, documents, matters/projects, chat UI). LegalAnt handles Indian legal workflows and returns structured JSON through a dedicated API layer.

## Architecture

LegalAnt assets are **vendored in-repo** at `troy/legalant/` (agents, skills, schemas). The backend loads these at runtime — no separate LegalAnt checkout is required.

```
troy/legalant/          ← agent & skill prompts (document-review-agent, lexis, …)
troy/backend/src/lib/legalant/   ← orchestration, routing, API
Project Assistant       ← legalant_run_workflow tool (project chats)
Project LegalAnt tab    ← direct workflow UI
/api/legalant/*         ← REST API
```

### Separation of concerns

| Layer | Location | Responsibility |
|-------|----------|----------------|
| API routes | `backend/src/routes/legalant.ts` | HTTP endpoints, auth, error mapping |
| Schemas | `backend/src/lib/legalant/schemas.ts` | Request/response validation |
| Router | `backend/src/lib/legalant/router.ts` | Workflow classification |
| Documents | `backend/src/lib/legalant/documents.ts` | Matter/document linking + text extraction |
| Client | `backend/src/lib/legalant/client.ts` | External LegalAnt HTTP client |
| Orchestrator | `backend/src/lib/legalant/orchestrator.ts` | Workflow execution |
| UI | `frontend/src/app/components/legalant/` | Matter view panel + results display |

## Matter mapping

Troy **projects** map to LegalAnt **matters**:

- `matter_id` = project UUID (`projects.id`)
- Documents must belong to the same project (`documents.project_id`)
- Document IDs, filenames, and matter association are preserved in `source_docs`

## API endpoints

All endpoints require Supabase Bearer auth (same as other Troy APIs).

| Method | Path | Workflow |
|--------|------|----------|
| POST | `/api/legalant/review` | `contract_review` |
| POST | `/api/legalant/research` | `legal_research` |
| POST | `/api/legalant/redline` | `redline` |
| POST | `/api/legalant/dd` | `dd` |
| POST | `/api/legalant/mca` | `mca` |
| POST | `/api/legalant/translate` | `translation` |
| POST | `/api/legalant/advisory` | `advisory` |
| POST | `/api/legalant/litigation` | `litigation` |
| POST | `/api/legalant/arbitration` | `arbitration` |
| POST | `/api/legalant/route` | Classification only |
| POST | `/api/legalant/run` | Auto-route + execute |

### Request body

```json
{
  "matter_id": "project-uuid",
  "document_ids": ["doc-uuid-1", "doc-uuid-2"],
  "user_query": "Review indemnity and termination clauses",
  "jurisdiction": "India",
  "workflow_metadata": {}
}
```

### Response shape

```json
{
  "matter_id": "project-uuid",
  "workflow": "contract_review",
  "summary": "...",
  "findings": [
    {
      "severity": "high",
      "issue": "...",
      "why_it_matters": "...",
      "suggested_change": "...",
      "citation": "...",
      "confidence": 0.9
    }
  ],
  "red_flags": [],
  "next_actions": [],
  "source_docs": [{ "document_id": "...", "filename": "..." }],
  "model_used": "gemini-3-flash-preview"
}
```

### Error format

Errors return stable codes and preserve matter context when available:

```json
{
  "code": "DOCUMENT_NOT_FOUND",
  "detail": "Document not found: ...",
  "matter_id": "project-uuid"
}
```

## Configuration

Add to `backend/.env`:

```bash
LEGALANT_ENABLED=true
LEGALANT_BASE_URL=              # Optional external LegalAnt service URL
LEGALANT_API_KEY=               # Bearer token for external service
LEGALANT_MODEL=gemini-3-flash-preview
LEGALANT_MODEL_PROVIDER=auto    # auto | anthropic | openai | gemini
LEGALANT_ROUTING_MODEL=gemini-3-flash-preview
LEGALANT_TIMEOUT_MS=120000
LEGALANT_MAX_RETRIES=2
LEGALANT_RETRY_DELAY_MS=1000
```

When `LEGALANT_BASE_URL` is unset, Troy runs workflows locally using the configured LLM provider (Anthropic, OpenAI, or Gemini — same keys as the rest of Troy).

## UI usage

### Project Assistant (recommended)

In a **project assistant chat**, ask Indian legal questions naturally, e.g.:

- “Review this NDA under Indian law”
- “Run due diligence on the attached SPA”
- “Check MCA compliance indicators in these filings”

Troy will call `legalant_run_workflow`, run the matching LegalAnt agent from `troy/legalant/agents/`, and show an expandable LegalAnt results card in the chat.

### LegalAnt tab

1. Open a project (matter) in Troy.
2. Select the **LegalAnt** tab.
3. Choose a workflow or leave **Auto-detect**.
4. Select one or more ready documents.
5. Enter a query and jurisdiction (defaults to India).
6. Click **Run analysis** to view summary, issues, red flags, citations, and suggested edits.
7. Use **Export** to download the JSON response.

## Supported Indian-law workflows

The integration is designed to extend toward:

- Indian contract review
- Indian legal research
- MCA due diligence
- RBI / SEBI / FEMA advisory
- Litigation and arbitration support
- Legal translation with terminology preservation

Workflow-specific guidance lives in `backend/src/lib/legalant/prompts.ts` and can be extended without changing the UI.

## Testing

```bash
npm install --prefix backend
npm run test --prefix backend
npm run build --prefix backend
npm run build --prefix frontend
```

Tests cover routing, schema validation, error payloads, and matter/document linking.

## External LegalAnt service contract

When `LEGALANT_BASE_URL` is configured, Troy POSTs to:

```
{LEGALANT_BASE_URL}/workflows/{workflow}
```

with the same JSON payload (including extracted document text). The external service must return the shared response schema above.
