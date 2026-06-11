# LegalAnt (in-repo)

Indian legal workflow assets vendored inside Troy. The backend loads agents and skills from this directory at runtime.

```
legalant/
├── agents/     # LegalAnt agent & orchestrator prompts
├── skills/     # Universal standards, contract basics, Indian law defaults
└── schemas/    # matter.json, dd-register.json, etc.
```

Workflow execution is handled by `backend/src/lib/legalant/` and exposed via:

- **Project Assistant** — `legalant_run_workflow` tool in project chats
- **LegalAnt tab** — direct workflow UI on the project page
- **API** — `/api/legalant/*`

Configure optional overrides in `backend/.env`:

```bash
LEGALANT_REPO_PATH=../legalant   # default when running from backend/
```
