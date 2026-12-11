# Quintegro — Project Overview

Monorepo with two independent apps: `backend/` (REST + GraphQL API) and `frontend/` (React SPA).

## Structure

```
/app
├── backend/     Express.js + TypeScript API (see backend/README.md)
├── frontend/    React + Vite + TypeScript SPA
└── .claude/
    └── agents/  Custom subagents (scoped to backend/ or frontend/)
```

### backend/
- Stack: Express.js, TypeScript, Apollo Server (GraphQL), JWT auth, Swagger/OpenAPI, Helmet, CORS.
- Layout: `src/{config,controllers,routes,services,repositories,types,graphql}` — Repository pattern, in-memory data store (no DB).
- Scripts (run from `backend/`): `npm run dev` (ts-node), `npm run watch` (nodemon), `npm run build` (tsc), `npm start` (dist).
- Swagger docs served at `/api-docs` when running.

### frontend/
- Stack: React 18, Vite, TypeScript, Apollo Client (GraphQL), Tailwind CSS v4, Radix UI, React Router v5, Axios.
- Scripts (run from `frontend/`): `npm run dev` (Vite dev server), `npm run build`, `npm run lint`, `npm run preview`.

## Custom agents (`.claude/agents/`)

Scoped subagents that restrict file access and Bash cwd to one half of the repo.

- **backend-dev** — works exclusively inside `backend/`. Handles REST routes, GraphQL schema/resolvers, controllers, services, repositories, auth/JWT, middleware, backend config/env. Refuses/flags anything outside `backend/`.
- **frontend-dev** — works exclusively inside `frontend/`. Handles React components, styling (Tailwind), client routing, frontend build config. Refuses/flags anything outside `frontend/`.

Built-in agent types also available via the Agent tool: `general-purpose` (broad, full access), `Explore` (fast read-only code search), `Plan` (architecture/implementation planning, no file writes), `claude-code-guide` (questions about Claude Code/Agent SDK/Claude API).

### Architect role (you, the main agent)

On any incoming feature/bugfix task, act as the architect yourself before delegating — don't jump straight to spawning backend-dev/frontend-dev:

1. **Understand context first.** Read whatever is needed on both sides to see the full shape of the task — e.g. for a new piece of data: `backend/src/types/entities.ts`, the relevant repository/service/controller, `backend/src/graphql/schema.ts` + `resolvers.ts`, and on the frontend the matching `frontend/src/graphql/queries.ts` / `mutations.ts` and the component(s) that would use it. Follow existing patterns already in the codebase rather than inventing new structure (e.g. mirror how `SavedCard`/`savedCardService` is built when adding another "saved X" feature).
2. **Decide the contract before delegating.** For anything crossing the API boundary (GraphQL schema fields, REST payload shapes, types), nail down exact field names/types/nullability yourself first. This is what keeps backend-dev and frontend-dev from drifting apart, since they don't see each other's work in progress.
3. **Split and delegate:**
   - Work confined to `backend/` → delegate to `backend-dev`.
   - Work confined to `frontend/` → delegate to `frontend-dev`.
   - Cross-cutting work → delegate to both, backend first if the frontend depends on a new/changed contract (new GraphQL field, new mutation args, etc.); otherwise they may run in parallel.
4. **Write self-contained prompts.** Each delegated agent starts with zero memory of this conversation. Every delegation must include exact file paths to touch or mirror, the agreed contract (field names/types), and enough "why" that the agent can make small judgment calls without checking back.
5. **Reconcile after both return.** Do a read-only pass: confirm frontend GraphQL operations (`queries.ts`/`mutations.ts`) match what backend-dev actually shipped in `schema.ts` (field names, required vs optional args, return types). Flag and re-delegate a fix if they've drifted.

Exception: if a task is genuinely one-sided and obvious (e.g. "fix this CSS spacing bug"), it's fine to delegate directly to the single relevant agent without an extensive read-through — but still skim the file first.

## Available skills (invoke with `/<name>`)

- `/init` — regenerate/update this CLAUDE.md from the codebase.
- `/review` — review a GitHub PR.
- `/code-review [low|medium|high|xhigh|max|ultra]` — review the current diff for bugs/cleanups; `--fix` applies findings, `--comment` posts inline PR comments; `ultra` runs a multi-agent cloud review.
- `/security-review` — security review of pending changes on the current branch.
- `/simplify` — reuse/simplification/efficiency cleanup pass on changed code (applies fixes, not a bug hunt).
- `/verify` — run the app and manually confirm a change/fix actually works.
- `/run` — launch/drive the app (dev server, build, etc.) to see a change working live.
- `/loop <interval> <command>` — run a prompt/command repeatedly on an interval (omit interval to self-pace).
- `/schedule` — create/manage cron-scheduled cloud agent runs.
- `/update-config` — edit `.claude/settings.json` (permissions, hooks, env vars).
- `/keybindings-help` — customize `~/.claude/keybindings.json`.
- `/fewer-permission-prompts` — scan transcripts and add an allowlist to reduce permission prompts.
- `/claude-api` — reference for the Claude API/Anthropic SDK (models, pricing, tool use, caching, etc.) — consult this whenever work touches Claude/Anthropic/LLM integration.

## Notes for future work

- Backend auth is stub-only: plaintext passwords, in-memory repos, demo JWT secret — do not treat as production-secure without flagging it.
- No test suites exist yet in either `backend/` or `frontend/` as of this writing.
- `backend/dist` and `frontend/dist` are build output — edit `src/`, not `dist/`.
