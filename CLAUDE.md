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

Scoped subagents that restrict file access and Bash cwd to one half of the repo. Use these instead of the general-purpose agent when a task is clearly backend-only or frontend-only — they won't touch the other side.

- **backend-dev** — works exclusively inside `backend/`. Handles REST routes, GraphQL schema/resolvers, controllers, services, repositories, auth/JWT, middleware, backend config/env. Refuses/flags anything outside `backend/`.
- **frontend-dev** — works exclusively inside `frontend/`. Handles React components, styling (Tailwind), client routing, frontend build config. Refuses/flags anything outside `frontend/`.

Built-in agent types also available via the Agent tool: `general-purpose` (broad, full access), `Explore` (fast read-only code search), `Plan` (architecture/implementation planning, no file writes), `claude-code-guide` (questions about Claude Code/Agent SDK/Claude API).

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
