import { NextRequest, NextResponse } from "next/server";
import ZAI from "z-ai-web-dev-sdk";
import { db } from "@/lib/db";
import { deserializeScript } from "@/lib/video-script";

interface Params {
  params: Promise<{ id: string }>;
}

/** A job older than this while "generating" is considered dead. */
const STALE_MS = 15 * 60 * 1000;

/** Pulls the first usable video URL out of the loosely-typed async result. */
function extractVideoUrl(result: unknown): string | null {
  if (typeof result !== "object" || result === null) return null;
  const r = result as Record<string, unknown>;
  if (typeof r.video_url === "string" && r.video_url) return r.video_url;
  if (Array.isArray(r.video_result)) {
    for (const item of r.video_result) {
      if (typeof item === "object" && item !== null) {
        const url = (item as Record<string, unknown>).url;
        if (typeof url === "string" && url) return url;
      }
    }
  }
  if (typeof r.url === "string" && r.url) return r.url;
  if (typeof r.video === "string" && r.video) return r.video;
  return null;
}

/** GET /api/tools/video-generator/[id] - job status; polls the provider while generating. */
export async function GET(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  if (!id || id.length > 64) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }

  const job = await db.videoJob.findUnique({ where: { id } });
  if (!job) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }

  let { status, videoUrl, error } = job;

  if (status === "generating" && job.taskId) {
    const age = Date.now() - job.updatedAt.getTime();
    if (age > STALE_MS) {
      status = "failed";
      error = "Generation timed out - please try again";
      await db.videoJob.update({ where: { id: job.id }, data: { status, error } });
    } else {
      try {
        const zai = await ZAI.create();
        const result = await zai.async.result.query(job.taskId);
        const taskStatus: string =
          typeof result?.task_status === "string" ? result.task_status : "PROCESSING";
        if (taskStatus === "SUCCESS") {
          const url = extractVideoUrl(result);
          if (url) {
            status = "completed";
            videoUrl = url;
            error = null;
            await db.videoJob.update({
              where: { id: job.id },
              data: { status, videoUrl },
            });
          } else {
            status = "failed";
            error = "The video service returned no file - please try again";
            await db.videoJob.update({ where: { id: job.id }, data: { status, error } });
          }
        } else if (taskStatus === "FAIL") {
          status = "failed";
          error = "The video service could not render this brief - try adjusting it and retry";
          await db.videoJob.update({ where: { id: job.id }, data: { status, error } });
        }
      } catch {
        // Provider hiccup - keep the job in "generating" and let the next poll retry.
      }
    }
  }

  return NextResponse.json({
    id: job.id,
    status,
    script: deserializeScript(job.script),
    videoUrl,
    error,
    createdAt: job.createdAt.toISOString(),
  });
}
