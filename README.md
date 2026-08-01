# Bug Repro Pack

Cloudflare Workers + TypeScript MCP server for turning supplied bug material into structured, reproducible bug report packages.

## Identity

- App slug: `bug-repro-pack`
- Worker name: `bug-repro-pack`
- GitHub repo: `https://github.com/YanKe1816/bug-repro-pack`
- Support email: `sidcraigau@gmail.com`

## Routes

- `GET /` returns a minimal identity page for Bug Repro Pack.
- `GET /health` returns app health metadata.
- `POST /mcp` handles MCP JSON-RPC requests.

## MCP Tools

- `extract_bug_facts`
- `check_repro_completeness`
- `build_bug_pack`

Each tool is read-only, idempotent, closed-world, and returns `structuredContent` with a stable `status` and `errors` contract.

## Local Checks

```bash
npm install
npm run typecheck
npm run test:mcp:local
```
