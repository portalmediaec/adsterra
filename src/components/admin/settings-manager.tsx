"use client";

import * as React from "react";
import { Loader2, RefreshCw, Save } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { ImageUpload } from "./image-upload";

interface Settings {
  siteName: string;
  tagline: string | null;
  logo: string | null;
  description: string | null;
  pinterest: string | null;
  xUrl: string | null;
  facebook: string | null;
  contactEmail: string | null;
  googleVerification: string | null;
  defaultDirectLink: string | null;
  jobsReferralUrl: string | null;
}

const EMPTY: Settings = {
  siteName: "ToolHub",
  tagline: "",
  logo: "",
  description: "",
  pinterest: "",
  xUrl: "",
  facebook: "",
  contactEmail: "",
  googleVerification: "",
  defaultDirectLink: "",
  jobsReferralUrl: "",
};

function isKeyResponse(value: unknown): value is { key: string } {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as Record<string, unknown>).key === "string"
  );
}

export function SettingsManager() {
  const [form, setForm] = React.useState<Settings>(EMPTY);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    fetch("/api/site-settings")
      .then((r) => r.json())
      .then((data) => {
        if (data.settings) setForm({ ...EMPTY, ...data.settings });
      })
      .finally(() => setLoading(false));
  }, []);

  const update = <K extends keyof Settings>(key: K, value: Settings[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const [indexnowKey, setIndexnowKey] = React.useState<string | null>(null);
  const [keyLoading, setKeyLoading] = React.useState(true);
  const [regenerating, setRegenerating] = React.useState(false);
  const [origin, setOrigin] = React.useState("");

  React.useEffect(() => {
    setOrigin(window.location.origin);
    (async () => {
      try {
        const res = await fetch("/api/admin/indexnow");
        const data: unknown = await res.json().catch(() => null);
        if (res.ok && isKeyResponse(data)) {
          setIndexnowKey(data.key);
        } else {
          toast.error("Failed to load IndexNow key");
        }
      } catch {
        toast.error("Failed to load IndexNow key");
      } finally {
        setKeyLoading(false);
      }
    })();
  }, []);

  const regenerateIndexNowKey = async () => {
    setRegenerating(true);
    try {
      const res = await fetch("/api/admin/indexnow/regenerate", { method: "POST" });
      const data: unknown = await res.json().catch(() => null);
      if (res.ok && isKeyResponse(data)) {
        setIndexnowKey(data.key);
        toast.success(
          "IndexNow key regenerated - update the key in your search console integrations if you use one"
        );
      } else {
        toast.error("Failed to regenerate IndexNow key");
      }
    } catch {
      toast.error("Failed to regenerate IndexNow key");
    } finally {
      setRegenerating(false);
    }
  };

  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/site-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error("Save failed");
      toast.success("Settings saved");
    } catch {
      toast.error("Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12 text-muted-foreground">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading settings…
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold">General & SEO</h2>
          <p className="text-sm text-muted-foreground">Site identity, social links and verification.</p>
        </div>
        <Button onClick={save} disabled={saving}>
          {saving ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Save className="mr-1 h-4 w-4" />}
          Save all
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Site identity</CardTitle>
          <CardDescription>Shown in the header, footer and metadata.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="siteName">Site name</Label>
            <Input id="siteName" value={form.siteName} onChange={(e) => update("siteName", e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="tagline">Tagline</Label>
            <Input id="tagline" value={form.tagline || ""} onChange={(e) => update("tagline", e.target.value)} />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="description">Site description (meta)</Label>
            <Textarea id="description" value={form.description || ""} onChange={(e) => update("description", e.target.value)} rows={2} />
          </div>
          <div className="md:col-span-2">
            <ImageUpload value={form.logo || ""} onChange={(url) => update("logo", url)} label="Logo" />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Social links</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="facebook">Facebook</Label>
            <Input id="facebook" value={form.facebook || ""} onChange={(e) => update("facebook", e.target.value)} placeholder="https://facebook.com/…" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="xUrl">X (Twitter)</Label>
            <Input id="xUrl" value={form.xUrl || ""} onChange={(e) => update("xUrl", e.target.value)} placeholder="https://x.com/…" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="pinterest">Pinterest</Label>
            <Input id="pinterest" value={form.pinterest || ""} onChange={(e) => update("pinterest", e.target.value)} placeholder="https://pinterest.com/…" />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">SEO &amp; verification</CardTitle>
          <CardDescription>Google Search Console verification content value.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="contactEmail">Contact email</Label>
            <Input id="contactEmail" type="email" value={form.contactEmail || ""} onChange={(e) => update("contactEmail", e.target.value)} placeholder="support@example.com" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="gsc">Google site verification</Label>
            <Input id="gsc" value={form.googleVerification || ""} onChange={(e) => update("googleVerification", e.target.value)} placeholder="content value from Google" />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="ddl">Default Smart Direct Link (global fallback)</Label>
            <Input id="ddl" value={form.defaultDirectLink || ""} onChange={(e) => update("defaultDirectLink", e.target.value)} placeholder="https://…/smart-direct-link" />
            <p className="text-xs text-muted-foreground">
              Used only if the Ad Manager&rsquo;s &ldquo;Default Smart Direct Link&rdquo; slot is disabled.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Monetization — Referral programs</CardTitle>
          <CardDescription>
            External referral links used by site sections. Every Apply button on the /jobs page
            points to this URL, so referral credit is attributed to your account.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="jobsReferralUrl">Jobs page referral link (micro1)</Label>
            <Input
              id="jobsReferralUrl"
              value={form.jobsReferralUrl || ""}
              onChange={(e) => update("jobsReferralUrl", e.target.value)}
              placeholder="https://refer.micro1.ai/referral/jobs?referralCode=…"
            />
            <p className="text-xs text-muted-foreground">
              micro1 pays up to $3,000 for every referred candidate that gets hired and works 10 hours.
              Leave empty to use the built-in default link.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Automatic indexing (IndexNow)</CardTitle>
          <CardDescription>
            When you publish a tool or an article, ToolHub submits the URL automatically to the
            IndexNow protocol (Google, Bing, Yandex). The key below is public and served at
            /&#123;key&#125;.txt as required by the protocol.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="min-w-0 flex-1 break-all rounded-md border border-border bg-muted px-3 py-2 font-mono text-sm">
              {keyLoading ? (
                <span className="text-muted-foreground">Loading…</span>
              ) : indexnowKey ? (
                indexnowKey
              ) : (
                <span className="text-muted-foreground">Unavailable</span>
              )}
            </div>
            <Button
              variant="outline"
              onClick={regenerateIndexNowKey}
              disabled={keyLoading || regenerating}
            >
              {regenerating ? (
                <Loader2 className="mr-1 h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="mr-1 h-4 w-4" />
              )}
              Regenerate key
            </Button>
          </div>
          <p className="break-all text-xs text-muted-foreground">
            {origin && indexnowKey ? `${origin}/${indexnowKey}.txt` : "https://your-domain.com/….txt"}
          </p>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button onClick={save} disabled={saving}>
          {saving ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Save className="mr-1 h-4 w-4" />}
          Save all settings
        </Button>
      </div>
    </div>
  );
}
