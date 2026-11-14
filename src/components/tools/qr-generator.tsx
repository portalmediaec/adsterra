"use client";

import * as React from "react";
import QRCode from "qrcode";
import { Download, QrCode, Sparkles } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

const SIZES = [128, 256, 512, 1024];
const LEVELS = [
  { value: "L", label: "Low (7%)" },
  { value: "M", label: "Medium (15%)" },
  { value: "Q", label: "Quartile (25%)" },
  { value: "H", label: "High (30%)" },
];

export function QrGenerator() {
  const [text, setText] = React.useState("https://");
  const [size, setSize] = React.useState(256);
  const [level, setLevel] = React.useState<"L" | "M" | "Q" | "H">("M");
  const [fg, setFg] = React.useState("#000000");
  const [bg, setBg] = React.useState("#ffffff");
  const [dataUrl, setDataUrl] = React.useState<string>("");
  const [error, setError] = React.useState<string>("");

  React.useEffect(() => {
    let active = true;
    if (!text.trim()) {
      setDataUrl("");
      setError("");
      return;
    }
    QRCode.toDataURL(text, {
      width: size,
      errorCorrectionLevel: level,
      margin: 2,
      color: { dark: fg, light: bg },
    })
      .then((url) => {
        if (active) {
          setDataUrl(url);
          setError("");
        }
      })
      .catch((e) => {
        if (active) setError(e?.message || "Failed to generate QR code");
      });
    return () => {
      active = false;
    };
  }, [text, size, level, fg, bg]);

  const download = () => {
    if (!dataUrl) return;
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = "qrcode.png";
    a.click();
  };

  return (
    <Card className="overflow-hidden">
      <CardHeader>
        <div className="flex items-center gap-2">
          <QrCode className="h-5 w-5 text-primary" />
          <CardTitle>QR Code Generator</CardTitle>
        </div>
        <CardDescription>
          Create a free, downloadable QR code for any link, text, or contact card — no signup.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-6 md:grid-cols-2">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="qr-text">Content</Label>
            <Textarea
              id="qr-text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Enter a URL or any text…"
              rows={3}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Size</Label>
              <Select value={String(size)} onValueChange={(v) => setSize(Number(v))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SIZES.map((s) => (
                    <SelectItem key={s} value={String(s)}>
                      {s}px
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Error correction</Label>
              <Select value={level} onValueChange={(v) => setLevel(v as typeof level)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {LEVELS.map((l) => (
                    <SelectItem key={l.value} value={l.value}>
                      {l.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="qr-fg">Foreground</Label>
              <Input id="qr-fg" type="color" value={fg} onChange={(e) => setFg(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="qr-bg">Background</Label>
              <Input id="qr-bg" type="color" value={bg} onChange={(e) => setBg(e.target.value)} />
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border bg-muted/20 p-4">
          {error ? (
            <p className="text-sm text-destructive">{error}</p>
          ) : dataUrl ? (
            <>              <img
                src={dataUrl}
                alt="Generated QR code"
                className="h-48 w-48 rounded-md bg-white p-2 md:h-56 md:w-56"
              />
              <Button onClick={download} className="w-full max-w-[220px]">
                <Download className="mr-2 h-4 w-4" /> Download PNG
              </Button>
            </>
          ) : (
            <div className="flex h-48 w-48 items-center justify-center text-center text-sm text-muted-foreground md:h-56 md:w-56">
              <span className="flex flex-col items-center gap-2">
                <Sparkles className="h-8 w-8 opacity-40" />
                Your QR code will appear here
              </span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
