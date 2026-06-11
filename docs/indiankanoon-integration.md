# Indian Kanoon Integration

Troy integrates with [Indian Kanoon](https://api.indiankanoon.org/) for India case law search and document retrieval. The API token stays on the server; the browser never sees it.

## Setup

1. Sign up at [api.indiankanoon.org/signup/](https://api.indiankanoon.org/signup/).
2. Copy your shared API token from the dashboard.
3. Add to `backend/.env`:

```bash
INDIANKANOON_API_TOKEN=your-token-here
```

4. Restart the backend.

No frontend environment variables are required.

## Authentication

Every request to Indian Kanoon includes:

```
Authorization: Token <INDIANKANOON_API_TOKEN>
Accept: application/json
```

Troy uses **token authentication only** — not the public/private key flow.

## Architecture

```
Browser → Troy Express API (/api/legal/*) → lib/indiankanoon.ts → api.indiankanoon.org
```

| Layer | Path |
|-------|------|
| Service | `backend/src/lib/indiankanoon.ts` |
| Types | `backend/src/types/indiankanoon.ts` |
| Errors | `backend/src/lib/indiankanoon/errors.ts` |
| Normalization | `backend/src/lib/indiankanoon/normalize.ts` |
| In-memory cache | `backend/src/lib/indiankanoon/cache.ts` |
| Routes | `backend/src/routes/legal.ts` |
| Frontend UI | `frontend/src/app/(pages)/legal/page.tsx` |

## API Routes (Troy backend)

All routes require Supabase auth (`Authorization: Bearer <session>`).

### `POST /api/legal/search`

```json
{
  "query": "motor accident compensation",
  "doctypes": "supremecourt",
  "pagenum": 0
}
```

Response (normalized):

```json
{
  "found": 120,
  "results": [
    {
      "id": 123456,
      "title": "...",
      "headline": "...",
      "court": "Supreme Court of India",
      "publishDate": "1-1-2020",
      "citations": [],
      "docSize": 45000
    }
  ],
  "categories": [],
  "query": "motor accident compensation doctypes: supremecourt",
  "page": 0
}
```

### `GET /api/legal/document/:id`

Returns full judgment HTML (sanitized in the frontend viewer).

### `GET /api/legal/document/:id/metadata`

Returns title, court, dates, author, bench, and doc size.

### `GET /api/legal/document/:id/fragments?q=`

Returns matching text fragments for a query within a document.

## Service methods

```typescript
import {
  searchCases,
  getDocument,
  getDocumentMetadata,
  getDocumentFragment,
  getCourtCopy,
} from "./lib/indiankanoon";

await searchCases({
  formInput: "motor accident compensation",
  doctypes: "supremecourt",
  pagenum: 0,
});

await getDocument(123456);
await getDocumentMetadata(123456);
await getDocumentFragment(123456, "negligence");
await getCourtCopy(123456);
```

## Caching

In-memory TTL cache (no Redis required):

| Resource | TTL |
|----------|-----|
| Search results | 15 minutes |
| Document metadata | 24 hours |

## Error handling

Custom errors map Indian Kanoon HTTP status to safe frontend messages:

- `401` / `403` → `IndianKanoonAuthError`
- `429` → `IndianKanoonRateLimitError`
- `404` → document not found
- `5xx` → upstream unavailable

Detailed errors are logged server-side only.

## Frontend

Open **India Case Law** in the sidebar (`/legal`) or use the API client:

```typescript
import {
  searchIndianKanoon,
  getIndianKanoonDocument,
} from "@/app/lib/mikeApi";

const { results } = await searchIndianKanoon({
  query: "right to privacy",
  doctypes: "supremecourt",
});

const doc = await getIndianKanoonDocument(results[0].id);
```

Components:

- `frontend/src/app/components/legal/SearchBar.tsx`
- `frontend/src/app/components/legal/SearchResults.tsx`
- `frontend/src/app/components/legal/DocumentViewer.tsx`

## Example curl

```bash
curl -X POST http://localhost:3002/api/legal/search \
  -H "Authorization: Bearer $SUPABASE_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"query":"motor accident compensation","doctypes":"supremecourt"}'
```

## Security

- Token stored in `INDIANKANOON_API_TOKEN` only
- Input sanitized and length-limited
- Document IDs validated as positive integers
- 15s request timeout with retries for transient failures
- `POST /api/legal/search` uses the same rate limiter as chat endpoints

## Indian Kanoon upstream endpoints

| Operation | URL |
|-----------|-----|
| Search | `GET https://api.indiankanoon.org/search/` |
| Document | `GET https://api.indiankanoon.org/doc/{docid}/` |
| Court copy | `GET https://api.indiankanoon.org/origdoc/{docid}/` |
| Fragment | `GET https://api.indiankanoon.org/docfragment/{docid}/` |
| Metadata | `GET https://api.indiankanoon.org/docmeta/{docid}/` |

See [official documentation](https://api.indiankanoon.org/documentation/) for query operators and filters.
