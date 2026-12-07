"use client";

import * as React from "react";
import jsQR from "jsqr";
import {
  Camera,
  CameraOff,
  Check,
  Copy,
  ExternalLink,
  ImagePlus,
  Loader2,
  ScanLine,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type ScanResult = {
  text: string;
  source: "image" | "camera";
};

async function decodeImageFile(file: File): Promise<ScanResult | null> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read the file"));
    reader.readAsDataURL(file);
  });

  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Unsupported or corrupted image"));
    img.src = dataUrl;
  });

  const maxSide = 1600;
  const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas is not supported in this browser");
  ctx.drawImage(image, 0, 0, width, height);
  const imageData = ctx.getImageData(0, 0, width, height);
  const code = jsQR(imageData.data, imageData.width, imageData.height, {
    inversionAttempts: "attemptBoth",
  });
  return code ? { text: code.data, source: "image" } : null;
}

export function QrReader() {
  const [result, setResult] = React.useState<ScanResult | null>(null);
  const [imageError, setImageError] = React.useState<string>("");
  const [decoding, setDecoding] = React.useState(false);
  const [dragOver, setDragOver] = React.useState(false);
  const [cameraActive, setCameraActive] = React.useState(false);
  const [cameraError, setCameraError] = React.useState<string>("");
  const [copied, setCopied] = React.useState(false);

  const videoRef = React.useRef<HTMLVideoElement | null>(null);
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const streamRef = React.useRef<MediaStream | null>(null);
  const rafRef = React.useRef<number | null>(null);
  const inputRef = React.useRef<HTMLInputElement | null>(null);

  const stopCamera = React.useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) track.stop();
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  React.useEffect(() => stopCamera, [stopCamera]);

  const startCamera = async () => {
    setCameraError("");
    setResult(null);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Camera is not supported in this browser or context");
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      // Wait for the video element to exist after re-render.
      requestAnimationFrame(() => {
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        void video.play().catch(() => undefined);

        const tick = () => {
          const canvas = canvasRef.current;
          if (!canvas || !video || video.readyState < 2) {
            rafRef.current = requestAnimationFrame(tick);
            return;
          }
          const w = video.videoWidth;
          const h = video.videoHeight;
          if (w > 0 && h > 0) {
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext("2d", { willReadFrequently: true });
            if (ctx) {
              ctx.drawImage(video, 0, 0, w, h);
              const frame = ctx.getImageData(0, 0, w, h);
              const code = jsQR(frame.data, frame.width, frame.height, {
                inversionAttempts: "dontInvert",
              });
              if (code?.data) {
                setResult({ text: code.data, source: "camera" });
                stopCamera();
                return;
              }
            }
          }
          rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
      });
    } catch (e) {
      const message =
        e instanceof Error && e.name === "NotAllowedError"
          ? "Camera permission denied. Allow access and try again."
          : e instanceof Error
            ? e.message
            : "Could not start the camera";
      setCameraError(message);
      stopCamera();
    }
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setImageError("Please choose an image file (PNG, JPG, WebP…)");
      return;
    }
    setImageError("");
    setResult(null);
    setDecoding(true);
    try {
      const decoded = await decodeImageFile(file);
      if (decoded) {
        setResult(decoded);
      } else {
        setImageError("No QR code found in that image. Try a clearer or closer shot.");
      }
    } catch (e) {
      setImageError(e instanceof Error ? e.message : "Could not read that image");
    } finally {
      setDecoding(false);
    }
  };

  const onDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    void handleFile(e.dataTransfer.files?.[0]);
  };

  const copyResult = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Could not copy to clipboard");
    }
  };

  const isUrl = (text: string) => {
    try {
      const u = new URL(text);
      return u.protocol === "http:" || u.protocol === "https:";
    } catch {
      return false;
    }
  };

  return (
    <Card className="overflow-hidden">
      <CardHeader>
        <div className="flex items-center gap-2">
          <ScanLine className="h-5 w-5 text-primary" />
          <CardTitle>QR Code Reader</CardTitle>
        </div>
        <CardDescription>
          Decode a QR code from an image on your device or scan it live with your camera. Everything
          runs locally in your browser — nothing is uploaded.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-6 md:grid-cols-2">
        <div className="space-y-4">
          {/* Upload / drag & drop */}
          <div
            role="button"
            tabIndex={0}
            aria-label="Upload a QR code image"
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={onDrop}
            onClick={() => inputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") inputRef.current?.click();
            }}
            className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed p-6 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              dragOver
                ? "border-primary bg-primary/5"
                : "border-border bg-muted/20 hover:bg-muted/40"
            }`}
          >
            {decoding ? (
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            ) : (
              <ImagePlus className="h-8 w-8 text-muted-foreground" />
            )}
            <span className="text-sm font-medium">
              {decoding ? "Decoding…" : "Drop an image here or click to browse"}
            </span>
            <span className="text-xs text-muted-foreground">PNG, JPG, WebP — QR codes only</span>
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                void handleFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </div>
          {imageError && <p className="text-sm text-destructive">{imageError}</p>}

          {/* Camera */}
          <div className="space-y-2">
            <Button
              type="button"
              variant={cameraActive ? "destructive" : "outline"}
              onClick={() => (cameraActive ? stopCamera() : void startCamera())}
              className="w-full"
            >
              {cameraActive ? (
                <>
                  <CameraOff className="mr-2 h-4 w-4" /> Stop camera
                </>
              ) : (
                <>
                  <Camera className="mr-2 h-4 w-4" /> Scan with camera
                </>
              )}
            </Button>
            {cameraError && <p className="text-sm text-destructive">{cameraError}</p>}
          </div>

          <div
            aria-hidden="true"
            className="relative hidden overflow-hidden rounded-md bg-muted/30 md:block"
            style={{ aspectRatio: "4 / 3" }}
          >
            <video
              ref={videoRef}
              playsInline
              muted
              className={`h-full w-full object-cover ${cameraActive ? "" : "invisible"}`}
            />
            {!cameraActive && (
              <div className="absolute inset-0 flex items-center justify-center text-sm text-muted-foreground">
                Camera preview appears here
              </div>
            )}
            {cameraActive && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="h-3/4 w-3/4 rounded-lg border-2 border-primary/70 shadow-[0_0_0_9999px_rgba(0,0,0,0.25)]" />
              </div>
            )}
          </div>
        </div>

        {/* Result panel */}
        <div className="flex flex-col justify-center gap-3 rounded-lg border border-dashed border-border bg-muted/20 p-4">
          {result ? (
            <>
              <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                {result.source === "camera" ? (
                  <Camera className="h-4 w-4" />
                ) : (
                  <ImagePlus className="h-4 w-4" />
                )}
                {result.source === "camera" ? "Scanned with camera" : "Decoded from image"}
              </div>
              <p className="max-h-40 overflow-y-auto break-words rounded-md border border-border bg-background p-3 font-mono text-sm">
                {result.text || "(empty content)"}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="outline" onClick={() => void copyResult()}>
                  {copied ? (
                    <>
                      <Check className="mr-2 h-4 w-4 text-primary" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="mr-2 h-4 w-4" /> Copy
                    </>
                  )}
                </Button>
                {isUrl(result.text) && (
                  <Button asChild>
                    <a
                      href={result.text}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                    >
                      <ExternalLink className="mr-2 h-4 w-4" /> Open link
                    </a>
                  </Button>
                )}
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center gap-2 text-center">
              <Upload className="h-8 w-8 opacity-40" />
              <span className="text-sm text-muted-foreground">
                The decoded content will appear here
              </span>
            </div>
          )}
        </div>
      </CardContent>
      {/* Hidden canvas used for camera frame decoding */}
      <canvas ref={canvasRef} className="hidden" aria-hidden="true" />
    </Card>
  );
}
