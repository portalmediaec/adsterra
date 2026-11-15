# Task 1-a — Video Downloader Component (coder)

## Result
- Created exactly one file: `src/components/tools/video-downloader.tsx` ("use client").
- No other files touched. No API routes created (parent/other agents own `/api/tools/video-info` and `/api/tools/video-download`).

## Exported component
- Named export: `export function VideoDownloader()`
- Also exports nothing else. Internal helpers kept file-private: `VideoInfo` interface, `formatBytes`, `toMb`, `MetaRow`, `LARGE_FILE_LIMIT = 150MB`.

## Implementation notes
- Mirrors `qr-reader.tsx` patterns: Card header icon+title (`FileVideo`, `text-primary`), `CardContent` grid `gap-6 md:grid-cols-2`, `text-sm text-destructive` inline errors, `toast` from "sonner", `void handler()` call convention, same result-panel styling (`border-dashed border-border bg-muted/20 p-4`).
- Left column: `Label`+`Input#video-url` (type url), primary full-width "Fetch video" button (Loader2 spin, disabled when empty/fetching), dashed disclaimer box.
- Right column: empty state (`FileVideo opacity-40`, "Video information will appear here"); loaded state with `<video controls preload="metadata">` preview (hidden via `previewErrored` on `onError`, replaced by a muted fallback note), meta rows (File name / Type / Size / Source: "Found via page metadata" vs "Direct file link"), Download button, Progress + `X.X MB / Y.Y MB` counter (aria-live), "Try another link" ghost reset.
- Fetch: POST `/api/tools/video-info` JSON `{ url }`; on `!res.ok` throws `data.error || "Could not fetch video info"`; toast.error + inline error.
- Download: if `size == null || size <= 150MB` → fetch `/api/tools/video-download?url=<encoded>`, read `res.body.getReader()` loop, accumulate `Uint8Array` chunks (`BlobPart[]`), `setProgress(total ? round(received/total*100) : 0)`, then `new Blob(chunks, { type: contentType })` → object URL anchor click → `setTimeout(() => URL.revokeObjectURL(...), 1000)`; toast.success("Video downloaded"). If `size > 150MB` → programmatic anchor click to the same endpoint (native download) + hint text "Large file — downloading natively".
- Reset clears url, result, both errors, progress, received, totalBytes, previewErrored. Reset and Download disabled while downloading (prevents state races / leaks).
- Relative API paths only (gateway-compatible). No emojis. Strict TS typed throughout.

## Verification
- `bun run lint`: PASS (no output, zero errors).
- `bunx tsc --noEmit`: zero errors in `video-downloader.tsx`; only pre-existing errors elsewhere (`examples/websocket/*` missing socket.io types, `skills/image-edit/scripts/image-edit.ts`, `src/app/(public)/blog/[slug]/page.tsx`, `src/components/ads/ScriptInjector.tsx`) — ignored per instructions.

## Notes for next agents
- Component is not yet imported anywhere; parent should render it (e.g. inside the tools grid/page) as `<VideoDownloader />` from `@/components/tools/video-downloader`.
- Backend contract consumed: `/api/tools/video-info` → `{ videoUrl, fileName, contentType, size: number|null, source: "direct"|"embedded", pageUrl? }` or `{ error }`; `/api/tools/video-download?url=` → binary stream with `content-length` header or `{ error }`.
