"use client";

import * as React from "react";
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Copy,
  Download,
  Loader2,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

/** localStorage key for the recent-jobs list (stored in this browser only). */
const STORAGE_KEY = "toolhub_video_jobs";
/** Maximum number of recent jobs kept locally. */
const MAX_STORED = 10;
/** Seconds after which the indeterminate progress bar caps at 95%. */
const PROGRESS_WINDOW_SECONDS = 180;
/** Feedback duration for the copied state. */
const COPIED_FEEDBACK_MS = 1500;

interface Option {
  value: string;
  label: string;
}

const INDUSTRY_OPTIONS: Option[] = [
  { value: "ecommerce", label: "E-commerce / Retail" },
  { value: "saas", label: "SaaS / Software" },
  { value: "restaurant", label: "Restaurant / Food" },
  { value: "fitness", label: "Fitness / Wellness" },
  { value: "beauty", label: "Beauty / Cosmetics" },
  { value: "realestate", label: "Real Estate" },
  { value: "education", label: "Education / Courses" },
  { value: "agency", label: "Agency / Services" },
  { value: "technology", label: "Technology / Electronics" },
  { value: "healthcare", label: "Healthcare" },
  { value: "fashion", label: "Fashion / Apparel" },
  { value: "entertainment", label: "Entertainment / Media" },
  { value: "nonprofit", label: "Non-profit" },
  { value: "other", label: "Other" },
];

const VIDEO_TYPE_OPTIONS: Option[] = [
  { value: "promotional", label: "Promotional video (offer / discount)" },
  { value: "product-launch", label: "Product launch" },
  { value: "brand-awareness", label: "Brand awareness" },
  { value: "explainer", label: "Explainer / Tutorial" },
  { value: "event", label: "Event / Announcement" },
  { value: "social-ad", label: "Social media ad" },
];

const STYLE_OPTIONS: Option[] = [
  { value: "cinematic", label: "Cinematic" },
  { value: "dynamic", label: "Modern & dynamic" },
  { value: "minimal", label: "Minimal & elegant" },
  { value: "playful", label: "Playful & colorful" },
  { value: "futuristic", label: "Tech & futuristic" },
];

const ASPECT_OPTIONS: Option[] = [
  { value: "16:9", label: "Landscape 16:9 (YouTube)" },
  { value: "9:16", label: "Vertical 9:16 (Reels / TikTok)" },
  { value: "1:1", label: "Square 1:1 (Feed)" },
];

const DURATION_OPTIONS: Array<{ value: number; label: string }> = [
  { value: 5, label: "5 seconds" },
  { value: 10, label: "10 seconds" },
];

const QUALITY_OPTIONS: Option[] = [
  { value: "speed", label: "Fast render" },
  { value: "quality", label: "High quality (slower)" },
];

const LANGUAGE_OPTIONS: Option[] = [
  { value: "en", label: "English" },
  { value: "es", label: "Spanish" },
  { value: "fr", label: "French" },
  { value: "de", label: "German" },
  { value: "pt", label: "Portuguese" },
  { value: "it", label: "Italian" },
];

interface PromoDetails {
  offer: string;
  promoCode: string;
  validity: string;
  cta: string;
  landingUrl: string;
}

/** POST /api/tools/video-generator request body — matches the API contract exactly. */
interface VideoBrief {
  companyName: string;
  industry: string;
  companyDescription: string;
  audience: string;
  website: string;
  slogan: string;
  videoType: string;
  style: string;
  aspectRatio: string;
  duration: number;
  quality: string;
  language: string;
  keyMessage: string;
  promo: PromoDetails;
}

interface VideoScript {
  title: string;
  hook: string;
  scenes: Array<{ visual: string; voiceover: string; onScreenText: string }>;
  cta: string;
  hashtags: string[];
  videoPrompt: string;
}

interface VideoJobResponse {
  id: string;
  status: "generating" | "scripting" | "completed" | "failed";
  script: VideoScript | null;
  videoUrl: string | null;
  error: string | null;
}

interface StoredJob {
  id: string;
  title: string;
  status: "generating" | "completed" | "failed";
  videoUrl: string | null;
  createdAt: string;
}

interface FormState {
  companyName: string;
  industry: string;
  companyDescription: string;
  audience: string;
  website: string;
  slogan: string;
  videoType: string;
  style: string;
  aspectRatio: string;
  duration: number;
  quality: string;
  language: string;
  keyMessage: string;
  offer: string;
  promoCode: string;
  validity: string;
  cta: string;
  landingUrl: string;
}

type Phase = "wizard" | "submitting" | "polling" | "done" | "failed";

const DEFAULT_FORM: FormState = {
  companyName: "",
  industry: "",
  companyDescription: "",
  audience: "",
  website: "",
  slogan: "",
  videoType: "",
  style: "cinematic",
  aspectRatio: "16:9",
  duration: 5,
  quality: "speed",
  language: "en",
  keyMessage: "",
  offer: "",
  promoCode: "",
  validity: "",
  cta: "Shop now",
  landingUrl: "",
};

function optionLabel(options: Option[], value: string): string {
  return options.find((option) => option.value === value)?.label ?? value;
}

function formatElapsed(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function formatCreatedAt(iso: string): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/** Keeps only well-formed { id, title, status, videoUrl, createdAt } entries from localStorage. */
function sanitizeStoredJob(value: unknown): StoredJob | null {
  if (typeof value !== "object" || value === null) return null;
  const record = value as Record<string, unknown>;
  if (typeof record.id !== "string" || record.id.length === 0) return null;
  const status: StoredJob["status"] =
    record.status === "completed" || record.status === "failed" ? record.status : "generating";
  return {
    id: record.id,
    title: typeof record.title === "string" && record.title.length > 0 ? record.title : "Untitled video",
    status,
    videoUrl: typeof record.videoUrl === "string" && record.videoUrl.length > 0 ? record.videoUrl : null,
    createdAt: typeof record.createdAt === "string" ? record.createdAt : "",
  };
}

/** Defensively parses a VideoJobResponse coming from fetch, tolerating partial fields. */
function parseJobResponse(value: unknown): VideoJobResponse | null {
  if (typeof value !== "object" || value === null) return null;
  const record = value as Record<string, unknown>;
  if (typeof record.id !== "string" || record.id.length === 0) return null;
  const status: VideoJobResponse["status"] =
    record.status === "completed" ||
    record.status === "failed" ||
    record.status === "scripting" ||
    record.status === "generating"
      ? record.status
      : "generating";
  let script: VideoScript | null = null;
  if (typeof record.script === "object" && record.script !== null) {
    const s = record.script as Record<string, unknown>;
    script = {
      title: typeof s.title === "string" ? s.title : "",
      hook: typeof s.hook === "string" ? s.hook : "",
      scenes: Array.isArray(s.scenes)
        ? s.scenes.map((scene) => {
            const sc = (typeof scene === "object" && scene !== null ? scene : {}) as Record<string, unknown>;
            return {
              visual: typeof sc.visual === "string" ? sc.visual : "",
              voiceover: typeof sc.voiceover === "string" ? sc.voiceover : "",
              onScreenText: typeof sc.onScreenText === "string" ? sc.onScreenText : "",
            };
          })
        : [],
      cta: typeof s.cta === "string" ? s.cta : "",
      hashtags: Array.isArray(s.hashtags)
        ? s.hashtags.filter((tag): tag is string => typeof tag === "string")
        : [],
      videoPrompt: typeof s.videoPrompt === "string" ? s.videoPrompt : "",
    };
  }
  return {
    id: record.id,
    status,
    script,
    videoUrl: typeof record.videoUrl === "string" && record.videoUrl.length > 0 ? record.videoUrl : null,
    error: typeof record.error === "string" ? record.error : null,
  };
}

/** Plain-text rendering of a script used for the Copy script button. */
function buildScriptText(script: VideoScript): string {
  const lines: string[] = [script.title, "", `Hook: ${script.hook}`];
  script.scenes.forEach((scene, index) => {
    lines.push(
      "",
      `Scene ${index + 1}`,
      `Visual: ${scene.visual}`,
      `Voiceover: ${scene.voiceover}`,
      `On-screen: ${scene.onScreenText}`
    );
  });
  lines.push("", `CTA: ${script.cta}`);
  if (script.hashtags.length > 0) lines.push(script.hashtags.join(" "));
  return lines.join("\n");
}

function HistoryStatusBadge({ status }: { status: StoredJob["status"] }) {
  if (status === "completed") {
    return (
      <Badge className="border-emerald-600/20 bg-emerald-600/10 text-[11px] text-emerald-700 dark:text-emerald-400">
        Completed
      </Badge>
    );
  }
  if (status === "failed") {
    return (
      <Badge variant="destructive" className="text-[11px]">
        Failed
      </Badge>
    );
  }
  return (
    <Badge variant="secondary" className="gap-1 text-[11px]">
      <Loader2 className="h-3 w-3 animate-spin" /> Rendering
    </Badge>
  );
}

interface ReviewRow {
  label: string;
  value: string;
}

function ReviewGroup({ heading, rows }: { heading: string; rows: ReviewRow[] }) {
  return (
    <div className="space-y-2 rounded-lg border p-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{heading}</p>
      <dl className="space-y-1.5 text-sm">
        {rows.map((row) => (
          <div key={row.label} className="flex items-start justify-between gap-3">
            <dt className="shrink-0 text-muted-foreground">{row.label}</dt>
            <dd className="min-w-0 break-words text-right font-medium">{row.value || "—"}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function ScriptPanel({
  script,
  onCopy,
  copied,
}: {
  script: VideoScript;
  onCopy: () => void;
  copied: boolean;
}) {
  const scenes = Array.isArray(script.scenes) ? script.scenes : [];
  return (
    <div className="space-y-3 rounded-lg border bg-background p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 text-base font-semibold">{script.title}</p>
        <Button type="button" variant="outline" size="sm" onClick={onCopy} className="shrink-0">
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />} Copy script
        </Button>
      </div>
      {script.hook && <p className="text-sm italic text-muted-foreground">{script.hook}</p>}
      <div className={cn("space-y-2", scenes.length > 3 && "max-h-64 overflow-y-auto pr-1")}>
        {scenes.map((scene, index) => (
          <div
            key={index}
            className="flex items-start gap-2 rounded-md border border-border/60 p-2.5 text-sm"
          >
            <Badge variant="secondary" className="mt-0.5 shrink-0 text-[11px]">
              {index + 1}
            </Badge>
            <div className="min-w-0 space-y-1">
              <p>
                <span className="text-muted-foreground">Visual:</span> {scene.visual}
              </p>
              <p>
                <span className="text-muted-foreground">Voiceover:</span> {scene.voiceover}
              </p>
              <p>
                <span className="text-muted-foreground">On-screen:</span> {scene.onScreenText}
              </p>
            </div>
          </div>
        ))}
      </div>
      {script.cta && <p className="text-sm font-semibold text-primary">CTA: {script.cta}</p>}
      {script.hashtags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {script.hashtags.map((tag) => (
            <Badge key={tag} variant="secondary" className="text-[11px]">
              {tag}
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}

export function AIVideoGenerator() {
  const [form, setForm] = React.useState<FormState>({ ...DEFAULT_FORM });
  const [step, setStep] = React.useState(1);
  const [phase, setPhase] = React.useState<Phase>("wizard");
  const [error, setError] = React.useState("");
  const [job, setJob] = React.useState<VideoJobResponse | null>(null);
  const [jobError, setJobError] = React.useState("");
  const [elapsed, setElapsed] = React.useState(0);
  const [copied, setCopied] = React.useState(false);
  const [recent, setRecent] = React.useState<StoredJob[]>([]);
  const [historyReady, setHistoryReady] = React.useState(false);
  const [openingId, setOpeningId] = React.useState("");

  const aliveRef = React.useRef(true);
  const copyTimerRef = React.useRef<number | null>(null);
  const pollInFlightRef = React.useRef(false);

  const isPromotional = form.videoType === "promotional";
  const jobId = job?.id ?? null;

  // Unmount guard + copy-timer cleanup.
  React.useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  // Load the recent-jobs list from localStorage once.
  React.useEffect(() => {
    let items: StoredJob[] = [];
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          items = parsed
            .map(sanitizeStoredJob)
            .filter((entry): entry is StoredJob => entry !== null)
            .slice(0, MAX_STORED);
        }
      }
    } catch {
      items = [];
    }
    setRecent(items);
    setHistoryReady(true);
  }, []);

  // Persist the list whenever it changes (single writer, after initial load).
  React.useEffect(() => {
    if (!historyReady) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(recent));
    } catch {
      // localStorage unavailable — the in-memory list still works this session.
    }
  }, [recent, historyReady]);

  const upsertHistory = React.useCallback((entry: StoredJob) => {
    setRecent((prev) => {
      const existing = prev.find((item) => item.id === entry.id);
      if (existing) {
        const merged: StoredJob = {
          ...existing,
          title: entry.title || existing.title,
          status: entry.status,
          videoUrl: entry.videoUrl ?? existing.videoUrl,
        };
        return [merged, ...prev.filter((item) => item.id !== merged.id)].slice(0, MAX_STORED);
      }
      const created: StoredJob = {
        ...entry,
        createdAt: entry.createdAt || new Date().toISOString(),
      };
      return [created, ...prev].slice(0, MAX_STORED);
    });
  }, []);

  // Poll GET /api/tools/video-generator/[id] every 5s while generating; elapsed ticks every 1s.
  React.useEffect(() => {
    if (phase !== "polling" || !jobId) return;
    let cancelled = false;

    const tick = async () => {
      if (cancelled || pollInFlightRef.current) return;
      pollInFlightRef.current = true;
      try {
        const res = await fetch(`/api/tools/video-generator/${encodeURIComponent(jobId)}`);
        if (cancelled) return;
        if (res.status === 404) {
          setJobError("This video job no longer exists on the server.");
          setPhase("failed");
          return;
        }
        if (!res.ok) return; // transient error — retry on the next tick
        const data = parseJobResponse(await res.json().catch(() => null));
        if (cancelled || !data) return;
        setJob(data);
        if (data.status === "completed") {
          setPhase("done");
          toast.success("Your video is ready");
          upsertHistory({
            id: data.id,
            title: data.script?.title ?? "",
            status: "completed",
            videoUrl: data.videoUrl,
            createdAt: "",
          });
        } else if (data.status === "failed") {
          setPhase("failed");
          upsertHistory({
            id: data.id,
            title: data.script?.title ?? "",
            status: "failed",
            videoUrl: data.videoUrl,
            createdAt: "",
          });
        }
      } catch {
        // network hiccup — the next tick retries
      } finally {
        pollInFlightRef.current = false;
      }
    };

    const elapsedTimer = window.setInterval(() => {
      if (!cancelled) setElapsed((seconds) => seconds + 1);
    }, 1000);
    const pollTimer = window.setInterval(() => void tick(), 5000);

    return () => {
      cancelled = true;
      window.clearInterval(elapsedTimer);
      window.clearInterval(pollTimer);
    };
  }, [phase, jobId, upsertHistory]);

  const update = (patch: Partial<FormState>) => setForm((prev) => ({ ...prev, ...patch }));

  const steps = React.useMemo<Array<{ id: number; label: string }>>(() => {
    const list: Array<{ id: number; label: string }> = [
      { id: 1, label: "Company" },
      { id: 2, label: "Video" },
    ];
    if (isPromotional) list.push({ id: 3, label: "Promotion" });
    list.push({ id: 4, label: "Review" });
    return list;
  }, [isPromotional]);

  const stepPosition = Math.max(
    1,
    steps.findIndex((entry) => entry.id === step) + 1
  );
  const wizardProgress = Math.round((stepPosition / steps.length) * 100);
  const renderProgress = Math.min(95, Math.round((elapsed / PROGRESS_WINDOW_SECONDS) * 100));
  const failedMessage =
    job?.error || jobError || "Something went wrong while generating your video. Please try again.";
  const aspectStyle =
    form.aspectRatio === "9:16" ? "9 / 16" : form.aspectRatio === "1:1" ? "1 / 1" : "16 / 9";

  const validateStep = (stepId: number): string | null => {
    if (stepId === 1) {
      const name = form.companyName.trim();
      if (name.length < 2 || name.length > 80) {
        return "Company name must be between 2 and 80 characters.";
      }
      if (!form.industry) return "Choose an industry.";
      const description = form.companyDescription.trim();
      if (description.length < 10 || description.length > 1000) {
        return "Company description must be between 10 and 1000 characters.";
      }
    }
    if (stepId === 2 && !form.videoType) return "Choose a video type.";
    if (stepId === 3) {
      const offer = form.offer.trim();
      if (offer.length < 2 || offer.length > 120) {
        return "Offer must be between 2 and 120 characters.";
      }
    }
    return null;
  };

  const handleNext = () => {
    const message = validateStep(step);
    if (message) {
      setError(message);
      toast.error(message);
      return;
    }
    setError("");
    setStep(step === 2 && !isPromotional ? 4 : Math.min(4, step + 1));
  };

  const handleBack = () => {
    setError("");
    if (step === 4 && isPromotional) {
      setStep(3);
      return;
    }
    setStep(Math.max(1, step - 1));
  };

  const buildBrief = (): VideoBrief => ({
    companyName: form.companyName.trim(),
    industry: form.industry,
    companyDescription: form.companyDescription.trim(),
    audience: form.audience.trim(),
    website: form.website.trim(),
    slogan: form.slogan.trim(),
    videoType: form.videoType,
    style: form.style,
    aspectRatio: form.aspectRatio,
    duration: form.duration,
    quality: form.quality,
    language: form.language,
    keyMessage: form.keyMessage.trim(),
    promo: {
      offer: form.offer.trim(),
      promoCode: form.promoCode.trim(),
      validity: form.validity.trim(),
      cta: form.cta.trim(),
      landingUrl: form.landingUrl.trim(),
    },
  });

  const handleGenerate = async () => {
    const stepsToValidate: number[] = isPromotional ? [1, 2, 3] : [1, 2];
    for (const stepId of stepsToValidate) {
      const message = validateStep(stepId);
      if (message) {
        setError(message);
        setStep(stepId);
        toast.error(message);
        return;
      }
    }
    setError("");
    setPhase("submitting");
    try {
      const res = await fetch("/api/tools/video-generator", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildBrief()),
      });
      const data = parseJobResponse(await res.json().catch(() => null));
      if (!aliveRef.current) return;
      if (!res.ok || !data) {
        setJob(null);
        setJobError(data?.error || "Could not start the video generation. Please try again.");
        setPhase("failed");
        return;
      }
      setJob(data);
      setJobError("");
      setElapsed(0);
      setPhase(data.status === "failed" ? "failed" : "polling");
      upsertHistory({
        id: data.id,
        title: data.script?.title || form.companyName.trim() || "Untitled video",
        status: data.status === "completed" ? "completed" : data.status === "failed" ? "failed" : "generating",
        videoUrl: data.videoUrl,
        createdAt: new Date().toISOString(),
      });
    } catch {
      if (!aliveRef.current) return;
      setJob(null);
      setJobError("Network error — could not reach the video service. Please try again.");
      setPhase("failed");
    }
  };

  const handleTryAgain = () => {
    setJob(null);
    setJobError("");
    setError("");
    setElapsed(0);
    setCopied(false);
    setStep(4);
    setPhase("wizard");
  };

  const handleResetAll = () => {
    setForm({ ...DEFAULT_FORM });
    setStep(1);
    setPhase("wizard");
    setJob(null);
    setJobError("");
    setError("");
    setElapsed(0);
    setCopied(false);
  };

  const handleCopyScript = () => {
    const script = job?.script;
    if (!script) return;
    if (!navigator.clipboard) {
      toast.error("Could not copy to clipboard");
      return;
    }
    navigator.clipboard
      .writeText(buildScriptText(script))
      .then(() => {
        setCopied(true);
        toast.success("Script copied to clipboard");
        if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
        copyTimerRef.current = window.setTimeout(() => setCopied(false), COPIED_FEEDBACK_MS);
      })
      .catch(() => toast.error("Could not copy to clipboard"));
  };

  const handleOpenJob = async (id: string) => {
    setOpeningId(id);
    try {
      const res = await fetch(`/api/tools/video-generator/${encodeURIComponent(id)}`);
      if (!aliveRef.current) return;
      if (res.status === 404) throw new Error("This job is no longer available on the server");
      if (!res.ok) throw new Error("Could not load this job");
      const data = parseJobResponse(await res.json().catch(() => null));
      if (!aliveRef.current) return;
      if (!data) throw new Error("Unexpected server response");
      setJob(data);
      setJobError("");
      setError("");
      setElapsed(0);
      setCopied(false);
      if (data.status === "completed") {
        setPhase("done");
      } else if (data.status === "failed") {
        setPhase("failed");
      } else {
        setPhase("polling");
      }
      if (data.status === "completed" || data.status === "failed") {
        upsertHistory({
          id: data.id,
          title: data.script?.title ?? "",
          status: data.status,
          videoUrl: data.videoUrl,
          createdAt: "",
        });
      }
    } catch (e) {
      if (aliveRef.current) {
        toast.error(e instanceof Error ? e.message : "Could not load this job");
      }
    } finally {
      if (aliveRef.current) setOpeningId("");
    }
  };

  const handleClearHistory = () => {
    setRecent([]);
    toast.success("Local list cleared");
  };

  const companyRows: ReviewRow[] = [
    { label: "Company", value: form.companyName.trim() },
    { label: "Industry", value: optionLabel(INDUSTRY_OPTIONS, form.industry) },
    { label: "Audience", value: form.audience.trim() },
    { label: "Website", value: form.website.trim() },
    { label: "Slogan", value: form.slogan.trim() },
  ];

  const videoRows: ReviewRow[] = [
    { label: "Video type", value: optionLabel(VIDEO_TYPE_OPTIONS, form.videoType) },
    { label: "Style", value: optionLabel(STYLE_OPTIONS, form.style) },
    { label: "Format", value: optionLabel(ASPECT_OPTIONS, form.aspectRatio) },
    { label: "Duration", value: `${form.duration} seconds` },
    { label: "Quality", value: optionLabel(QUALITY_OPTIONS, form.quality) },
    { label: "Language", value: optionLabel(LANGUAGE_OPTIONS, form.language) },
    { label: "Key message", value: form.keyMessage.trim() },
  ];

  const promoRows: ReviewRow[] = [
    { label: "Offer", value: form.offer.trim() },
    { label: "Promo code", value: form.promoCode.trim() },
    { label: "Validity", value: form.validity.trim() },
    { label: "Call to action", value: form.cta.trim() },
    { label: "Landing page", value: form.landingUrl.trim() },
  ];

  return (
    <Card className="overflow-hidden">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Clapperboard className="h-5 w-5 text-primary" />
          <CardTitle>AI Video Generator</CardTitle>
        </div>
        <CardDescription>
          Answer a short onboarding form about your company and campaign — AI writes the script and
          renders a short promo video. Free, no signup.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {phase === "wizard" && (
          <div className="space-y-6">
            {/* Progress + step indicator */}
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <Progress value={wizardProgress} className="flex-1" aria-label="Onboarding progress" />
                <span className="shrink-0 text-xs text-muted-foreground">
                  Step {stepPosition} of {steps.length}
                </span>
              </div>
              <ol className="flex items-center gap-2">
                {steps.map((entry, index) => {
                  const isDone = entry.id < step;
                  const isCurrent = entry.id === step;
                  return (
                    <React.Fragment key={entry.id}>
                      {index > 0 && (
                        <div
                          aria-hidden="true"
                          className={cn("h-px flex-1", isDone ? "bg-primary" : "bg-border")}
                        />
                      )}
                      <li
                        className="flex items-center gap-1.5"
                        aria-current={isCurrent ? "step" : undefined}
                      >
                        <span
                          className={cn(
                            "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-medium",
                            isDone && "border-primary bg-primary text-primary-foreground",
                            isCurrent && !isDone && "border-primary text-primary",
                            !isDone && !isCurrent && "border-border text-muted-foreground"
                          )}
                        >
                          {isDone ? <Check className="h-3 w-3" /> : entry.id}
                        </span>
                        <span
                          className={cn(
                            "text-xs",
                            isCurrent ? "font-medium text-foreground" : "text-muted-foreground"
                          )}
                        >
                          {entry.label}
                        </span>
                      </li>
                    </React.Fragment>
                  );
                })}
              </ol>
            </div>

            {/* Step 1 — company */}
            {step === 1 && (
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="vg-company">Company name *</Label>
                  <Input
                    id="vg-company"
                    maxLength={80}
                    placeholder="Acme Coffee Co."
                    value={form.companyName}
                    onChange={(e) => update({ companyName: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="vg-industry">Industry *</Label>
                  <Select value={form.industry} onValueChange={(value) => update({ industry: value })}>
                    <SelectTrigger id="vg-industry" className="w-full">
                      <SelectValue placeholder="Select an industry" />
                    </SelectTrigger>
                    <SelectContent>
                      {INDUSTRY_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="vg-description">What does your company do? *</Label>
                  <Textarea
                    id="vg-description"
                    rows={3}
                    maxLength={1000}
                    placeholder="Tell us what your company does and what makes it special…"
                    value={form.companyDescription}
                    onChange={(e) => update({ companyDescription: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="vg-audience">Target audience (optional)</Label>
                  <Input
                    id="vg-audience"
                    maxLength={300}
                    placeholder="e.g. coffee lovers, young professionals"
                    value={form.audience}
                    onChange={(e) => update({ audience: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="vg-website">Website (optional)</Label>
                  <Input
                    id="vg-website"
                    maxLength={200}
                    placeholder="https://example.com"
                    value={form.website}
                    onChange={(e) => update({ website: e.target.value })}
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="vg-slogan">Slogan (optional)</Label>
                  <Input
                    id="vg-slogan"
                    maxLength={120}
                    placeholder="Brewed better every day"
                    value={form.slogan}
                    onChange={(e) => update({ slogan: e.target.value })}
                  />
                </div>
              </div>
            )}

            {/* Step 2 — video characteristics */}
            {step === 2 && (
              <div className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="vg-type">Video type *</Label>
                    <Select value={form.videoType} onValueChange={(value) => update({ videoType: value })}>
                      <SelectTrigger id="vg-type" className="w-full">
                        <SelectValue placeholder="Select a video type" />
                      </SelectTrigger>
                      <SelectContent>
                        {VIDEO_TYPE_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="vg-style">Style</Label>
                    <Select value={form.style} onValueChange={(value) => update({ style: value })}>
                      <SelectTrigger id="vg-style" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {STYLE_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="vg-aspect">Aspect ratio</Label>
                    <Select
                      value={form.aspectRatio}
                      onValueChange={(value) => update({ aspectRatio: value })}
                    >
                      <SelectTrigger id="vg-aspect" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {ASPECT_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="vg-duration">Duration</Label>
                    <Select
                      value={String(form.duration)}
                      onValueChange={(value) => update({ duration: Number(value) })}
                    >
                      <SelectTrigger id="vg-duration" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {DURATION_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={String(option.value)}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="vg-quality">Quality</Label>
                    <Select value={form.quality} onValueChange={(value) => update({ quality: value })}>
                      <SelectTrigger id="vg-quality" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {QUALITY_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="vg-language">Script language</Label>
                    <Select value={form.language} onValueChange={(value) => update({ language: value })}>
                      <SelectTrigger id="vg-language" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {LANGUAGE_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="vg-message">Key message (optional)</Label>
                  <Textarea
                    id="vg-message"
                    rows={2}
                    maxLength={300}
                    placeholder="The one thing your video must say…"
                    value={form.keyMessage}
                    onChange={(e) => update({ keyMessage: e.target.value })}
                  />
                </div>
              </div>
            )}

            {/* Step 3 — promotion details (promotional videos only) */}
            {step === 3 && (
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="vg-offer">Offer *</Label>
                  <Input
                    id="vg-offer"
                    maxLength={120}
                    placeholder="50% OFF first month"
                    value={form.offer}
                    onChange={(e) => update({ offer: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="vg-promo-code">Promo code (optional)</Label>
                  <Input
                    id="vg-promo-code"
                    maxLength={40}
                    placeholder="SUMMER50"
                    value={form.promoCode}
                    onChange={(e) => update({ promoCode: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="vg-validity">Validity (optional)</Label>
                  <Input
                    id="vg-validity"
                    maxLength={120}
                    placeholder="Valid until Dec 31"
                    value={form.validity}
                    onChange={(e) => update({ validity: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="vg-cta">Call to action (optional)</Label>
                  <Input
                    id="vg-cta"
                    maxLength={60}
                    placeholder="Shop now"
                    value={form.cta}
                    onChange={(e) => update({ cta: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="vg-landing">Landing page (optional)</Label>
                  <Input
                    id="vg-landing"
                    maxLength={300}
                    placeholder="https://yourstore.com/sale"
                    value={form.landingUrl}
                    onChange={(e) => update({ landingUrl: e.target.value })}
                  />
                </div>
              </div>
            )}

            {/* Step 4 — review */}
            {step === 4 && (
              <div className="space-y-4">
                <div className="grid gap-3 md:grid-cols-2">
                  <ReviewGroup heading="Company" rows={companyRows} />
                  <ReviewGroup heading="Video" rows={videoRows} />
                  {isPromotional && (
                    <div className="md:col-span-2">
                      <ReviewGroup heading="Promotion" rows={promoRows} />
                    </div>
                  )}
                </div>
                <p className="rounded-lg border border-dashed p-3 text-xs text-muted-foreground">
                  Generation takes 1–3 minutes. The AI writes the script first, then renders a short
                  clip from it.
                </p>
              </div>
            )}

            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}

            {/* Wizard navigation */}
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
              <Button
                type="button"
                variant="outline"
                onClick={handleBack}
                disabled={step === 1}
                className="w-full sm:w-auto"
              >
                <ChevronLeft className="h-4 w-4" /> Back
              </Button>
              {step === 4 ? (
                <Button
                  type="button"
                  onClick={() => void handleGenerate()}
                  className="w-full sm:w-auto"
                >
                  <Sparkles className="h-4 w-4" /> Generate video
                </Button>
              ) : (
                <Button type="button" onClick={handleNext} className="w-full sm:w-auto">
                  Next <ChevronRight className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
        )}

        {/* Phase: submitting */}
        {phase === "submitting" && (
          <div
            aria-live="polite"
            className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border bg-muted/20 p-10 text-center"
          >
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
            <p className="text-sm font-medium">Writing your script…</p>
            <p className="text-xs text-muted-foreground">
              The AI is turning your brief into a video script.
            </p>
          </div>
        )}

        {/* Phase: polling */}
        {phase === "polling" && job && (
          <div className="space-y-4">
            <div
              aria-live="polite"
              className="space-y-3 rounded-lg border border-dashed border-border bg-muted/20 p-4"
            >
              <div className="flex items-center gap-3">
                <Loader2 className="h-5 w-5 shrink-0 animate-spin text-primary" />
                <div className="min-w-0">
                  <p className="text-sm font-medium">Generating video…</p>
                  <p className="text-xs text-muted-foreground">
                    Elapsed {formatElapsed(elapsed)} · usually done in 1–3 minutes
                  </p>
                </div>
              </div>
              <Progress value={renderProgress} aria-label="Video generation progress" />
            </div>
            {job.script && <ScriptPanel script={job.script} onCopy={handleCopyScript} copied={copied} />}
          </div>
        )}

        {/* Phase: done */}
        {phase === "done" && job && (
          <div className="space-y-4" aria-live="polite">
            <p className="text-sm font-medium">Your video is ready</p>
            <div className={cn(form.aspectRatio === "9:16" && "mx-auto max-w-[320px]")}>
              {job.videoUrl && (
                <video
                  src={job.videoUrl}
                  controls
                  playsInline
                  className="w-full rounded-lg border"
                  style={{ aspectRatio: aspectStyle }}
                />
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {job.videoUrl && (
                <a
                  href={job.videoUrl}
                  download
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(buttonVariants())}
                >
                  <Download className="h-4 w-4" /> Download
                </a>
              )}
              <Button type="button" variant="outline" onClick={handleCopyScript}>
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} Copy script
              </Button>
              <Button type="button" variant="ghost" onClick={handleResetAll}>
                Create another video
              </Button>
            </div>
            {job.script && <ScriptPanel script={job.script} onCopy={handleCopyScript} copied={copied} />}
          </div>
        )}

        {/* Phase: failed */}
        {phase === "failed" && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Video generation failed</AlertTitle>
            <AlertDescription className="flex flex-col items-start gap-3">
              <p>{failedMessage}</p>
              <Button type="button" size="sm" variant="outline" onClick={handleTryAgain}>
                Try again
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {/* Recent videos (always visible) */}
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-0.5">
              <h3 className="text-sm font-semibold">Recent videos</h3>
              <p className="text-xs text-muted-foreground" aria-live="polite">
                {recent.length === 0
                  ? "Videos you generate appear here — stored in this browser only."
                  : `${recent.length} job${recent.length === 1 ? "" : "s"} · stored in this browser only`}
              </p>
            </div>
            {recent.length > 0 && (
              <Button type="button" variant="ghost" size="sm" onClick={handleClearHistory}>
                <Trash2 className="h-3.5 w-3.5" /> Clear list
              </Button>
            )}
          </div>
          {recent.length > 0 && (
            <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
              {recent.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-border/60 bg-background px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{item.title}</p>
                    <p className="text-xs text-muted-foreground">{formatCreatedAt(item.createdAt)}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <HistoryStatusBadge status={item.status} />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => void handleOpenJob(item.id)}
                      disabled={openingId === item.id}
                    >
                      {openingId === item.id && (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      )}
                      Open
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
