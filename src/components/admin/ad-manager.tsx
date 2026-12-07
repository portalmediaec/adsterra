"use client";

import * as React from "react";
import { Loader2, Save, Monitor, Smartphone, Globe, Eye } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { toast } from "sonner";
import type { AdDevice } from "@/lib/ads";

interface AdSlot {
  id: string;
  name: string;
  code: string;
  enabled: boolean;
  device: AdDevice;
  updatedAt: string;
}

const SLOT_HINTS: Record<string, string> = {
  header: "Displayed below the navigation bar on every public page (728×90 desktop / 320×50 mobile).",
  sidebar: "Sticky 300×250 banner shown in the article sidebar on desktop.",
  "in-article": "Auto-injected after the 2nd paragraph and at the end of every article (300×250 / Native).",
  "social-bar": "Global invisible script injected into the <head>.",
  popunder: "Global invisible script injected before </body>.",
  "direct-link": "The default Smart Direct Link URL used by CTA buttons site-wide.",
};

export function AdManager() {
  const [slots, setSlots] = React.useState<AdSlot[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [savingId, setSavingId] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/ad-slots");
      if (!res.ok) throw new Error("Failed to load");
      const data = await res.json();
      setSlots(data.slots || []);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  const update = (id: string, patch: Partial<AdSlot>) =>
    setSlots((s) => s.map((slot) => (slot.id === id ? { ...slot, ...patch } : slot)));

  const save = async (slot: AdSlot) => {
    setSavingId(slot.id);
    try {
      const res = await fetch(`/api/ad-slots/${slot.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: slot.name,
          code: slot.code,
          enabled: slot.enabled,
          device: slot.device,
        }),
      });
      if (!res.ok) throw new Error("Save failed");
      const data = await res.json();
      setSlots((s) => s.map((x) => (x.id === slot.id ? data.slot : x)));
      toast.success(`${slot.name} saved`);
    } catch {
      toast.error("Failed to save slot");
    } finally {
      setSavingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12 text-muted-foreground">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading ad slots…
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold">Ad Spaces</h2>
        <p className="text-sm text-muted-foreground">
          Paste your Adsterra code into each slot. Toggles apply instantly on the live site.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {slots.map((slot) => (
          <Card key={slot.id} className={slot.enabled ? "border-primary/40" : undefined}>
            <CardHeader>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base">
                    {slot.name}
                    {slot.enabled ? (
                      <Badge className="bg-green-600 text-white">Active</Badge>
                    ) : (
                      <Badge variant="outline">Off</Badge>
                    )}
                  </CardTitle>
                  <CardDescription className="mt-1">
                    {SLOT_HINTS[slot.id] || slot.name}
                  </CardDescription>
                </div>
                <Switch
                  checked={slot.enabled}
                  onCheckedChange={(v) => update(slot.id, { enabled: v })}
                  aria-label="Toggle slot"
                />
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-2">
                <Label htmlFor={`code-${slot.id}`}>
                  {slot.id === "direct-link" ? "Direct link URL" : "Ad code (HTML + scripts)"}
                </Label>
                <Textarea
                  id={`code-${slot.id}`}
                  value={slot.code}
                  onChange={(e) => update(slot.id, { code: e.target.value })}
                  rows={slot.id === "direct-link" ? 2 : 6}
                  className="font-mono-code text-xs"
                  placeholder={
                    slot.id === "direct-link"
                      ? "https://www.profitableratecpm.com/…/…"
                      : '<script async data-cfasync="false" src="//..."></script>'
                  }
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <Label className="text-xs">Device targeting</Label>
                  <ToggleGroup
                    type="single"
                    value={slot.device}
                    onValueChange={(v) => v && update(slot.id, { device: v as AdDevice })}
                    variant="outline"
                    size="sm"
                  >
                    <ToggleGroupItem value="all" aria-label="All devices">
                      <Globe className="h-3 w-3" />
                      <span className="ml-1 text-xs">All</span>
                    </ToggleGroupItem>
                    <ToggleGroupItem value="desktop" aria-label="Desktop only">
                      <Monitor className="h-3 w-3" />
                      <span className="ml-1 text-xs">Desktop</span>
                    </ToggleGroupItem>
                    <ToggleGroupItem value="mobile" aria-label="Mobile only">
                      <Smartphone className="h-3 w-3" />
                      <span className="ml-1 text-xs">Mobile</span>
                    </ToggleGroupItem>
                  </ToggleGroup>
                </div>
                <Button size="sm" onClick={() => save(slot)} disabled={savingId === slot.id}>
                  {savingId === slot.id ? (
                    <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="mr-1 h-4 w-4" />
                  )}
                  Save
                </Button>
              </div>
              <p className="flex items-center gap-1 text-xs text-muted-foreground">
                <Eye className="h-3 w-3" />
                {slot.id === "direct-link"
                  ? "Used by CTA buttons when an article has no per-post override."
                  : "Scripts are re-created via createElement so they execute correctly."}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
