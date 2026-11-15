# Task 3-a — Admin API + Admin UI for Tools

## Work Record

### Files created
1. `src/app/api/tools/route.ts` — GET (admin list) + POST (create) for tools.
2. `src/app/api/tools/[id]/route.ts` — GET (single) + PUT (update, atomic FAQ replacement) + DELETE.
3. `src/components/admin/tools-manager.tsx` — client component: table, inline editor dialog, delete confirmation.

### Patterns matched
- Copied the exact style of `src/app/api/posts/route.ts` and `src/app/api/posts/[id]/route.ts`: `requireAdminApi()` guard, `NextResponse.json`, `Params = { params: Promise<{ id: string }> }`, `await params`.
- P2002 unique-slug conflict mapped to 409 `{ error: "A tool with that slug already exists" }` (duck-typed `err.code === "P2002"`, no extra imports needed).
- UI follows `cms-manager.tsx` (table + Switch publish toggle + delete AlertDialog) and `post-editor.tsx` (dialog layout: header border-b, ScrollArea body max-h-[70vh], footer with Cancel/Save, SEO + Direct Link bordered sections, MarkdownEditor usage, slugify auto-slug with touched flag).

### API contract implemented
- `GET /api/tools` (admin) -> `{ tools: AdminTool[] }`, ordered `order asc, name asc`, faqs ordered `order asc`.
- `POST /api/tools` (admin) body `{ name, slug, description?, widget?, howTo?, metaTitle?, metaDescription?, directLinkOverride?, directLinkLabel?, published?, order?, faqs?: {question, answer}[] }` -> 201 `{ tool }` | 400 `{ error }` (name/slug/widget) | 409 `{ error: "A tool with that slug already exists" }`. Faq rows missing question or answer are skipped; each kept row gets `order = index`.
- `GET /api/tools/:id` (admin) -> `{ tool }` | 404.
- `PUT /api/tools/:id` (admin) — partial-body friendly (toggle publish sends only `{ published }`, other fields fall back to existing). Full PUT replaces FAQs atomically inside `db.$transaction`: update tool -> `toolFaq.deleteMany({ toolId })` -> create each faq with `order = index`. -> `{ tool }` | 400 | 404 | 409.
- `DELETE /api/tools/:id` (admin) -> `{ ok: true }` (FAQs cascade).

### Manager component (for parent wiring)
- `export function ToolsManager()` — takes NO props. Render `<ToolsManager />` inside admin-dashboard.
- Also exports `AdminTool` / `AdminToolFaq` TypeScript interfaces.

### Verification
- `bun run lint`: passes, zero errors (output: `$ eslint .`).
- `bunx tsc --noEmit`: no errors in files created by this task (remaining errors are pre-existing in `examples/`, `skills/`, `(public)/blog/[slug]/page.tsx`, `ads/ScriptInjector.tsx`).
- Smoke tested via curl: all 5 endpoints compile and return 401 when unauthenticated (guard works).
- `src/components/admin/admin-dashboard.tsx` was NOT modified (per instructions).

## Summary
Admin tools management is complete: CRUD API with FAQ atomic replacement and slug-conflict handling, plus a self-contained admin UI (list, create/edit dialog with Markdown how-to + SEO + direct link + dynamic FAQ builder, publish toggle, delete confirmation) ready to be wired into the dashboard.
