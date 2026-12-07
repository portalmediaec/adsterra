"use client";

import * as React from "react";
import { Plus, Pencil, Trash2, Loader2, Save, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MarkdownEditor } from "./markdown-editor";
import { slugify } from "@/lib/slug";
import { toast } from "sonner";

export interface AdminToolFaq {
  question: string;
  answer: string;
}

export interface AdminTool {
  id: string;
  slug: string;
  name: string;
  description: string;
  widget: string;
  howTo: string;
  metaTitle: string | null;
  metaDescription: string | null;
  directLinkOverride: string | null;
  directLinkLabel: string | null;
  published: boolean;
  order: number;
  faqs: AdminToolFaq[];
}

interface GeneratedSeo {
  description: string;
  metaTitle: string;
  metaDescription: string;
  howTo: string;
  faqs: AdminToolFaq[];
}

interface ToolFormState {
  name: string;
  slug: string;
  description: string;
  widget: string;
  howTo: string;
  metaTitle: string;
  metaDescription: string;
  directLinkOverride: string;
  directLinkLabel: string;
  published: boolean;
  order: number;
  faqs: AdminToolFaq[];
}

const WIDGET_OPTIONS = [
  { value: "qr-generator", label: "QR Generator" },
  { value: "qr-reader", label: "QR Reader" },
  { value: "video-downloader", label: "Video Downloader" },
  { value: "domain-generator", label: "Domain Name Generator" },
  { value: "hosting-calculator", label: "Hosting Cost Calculator" },
  { value: "link-shortener", label: "Link Shortener" },
  { value: "ai-video-generator", label: "AI Video Generator" },
];

const widgetLabel = (value: string) =>
  WIDGET_OPTIONS.find((w) => w.value === value)?.label ?? value;

function isGeneratedSeo(value: unknown): value is GeneratedSeo {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  if (
    typeof v.description !== "string" ||
    typeof v.metaTitle !== "string" ||
    typeof v.metaDescription !== "string" ||
    typeof v.howTo !== "string" ||
    !Array.isArray(v.faqs)
  ) {
    return false;
  }
  return v.faqs.every(
    (f): f is AdminToolFaq =>
      typeof f === "object" &&
      f !== null &&
      typeof (f as Record<string, unknown>).question === "string" &&
      typeof (f as Record<string, unknown>).answer === "string"
  );
}

function emptyForm(): ToolFormState {
  return {
    name: "",
    slug: "",
    description: "",
    widget: "qr-generator",
    howTo: "",
    metaTitle: "",
    metaDescription: "",
    directLinkOverride: "",
    directLinkLabel: "",
    published: true,
    order: 0,
    faqs: [],
  };
}

export function ToolsManager() {
  const [tools, setTools] = React.useState<AdminTool[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [editorOpen, setEditorOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<AdminTool | null>(null);
  const [deleting, setDeleting] = React.useState<AdminTool | null>(null);

  const [form, setForm] = React.useState<ToolFormState>(emptyForm);
  const [slugTouched, setSlugTouched] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [generating, setGenerating] = React.useState(false);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/tools");
      const data = await res.json();
      setTools(data.tools || []);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  React.useEffect(() => {
    if (editing) {
      setForm({
        name: editing.name,
        slug: editing.slug,
        description: editing.description ?? "",
        widget: editing.widget || "qr-generator",
        howTo: editing.howTo ?? "",
        metaTitle: editing.metaTitle ?? "",
        metaDescription: editing.metaDescription ?? "",
        directLinkOverride: editing.directLinkOverride ?? "",
        directLinkLabel: editing.directLinkLabel ?? "",
        published: editing.published,
        order: editing.order ?? 0,
        faqs: editing.faqs.map((f) => ({ question: f.question, answer: f.answer })),
      });
      setSlugTouched(true);
    } else {
      setForm(emptyForm());
      setSlugTouched(false);
    }
  }, [editing, editorOpen]);

  const update = <K extends keyof ToolFormState>(key: K, value: ToolFormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const onNameChange = (name: string) => {
    setForm((f) => ({ ...f, name, slug: slugTouched ? f.slug : slugify(name) }));
  };

  const updateFaq = (index: number, key: keyof AdminToolFaq, value: string) =>
    setForm((f) => ({
      ...f,
      faqs: f.faqs.map((faq, i) => (i === index ? { ...faq, [key]: value } : faq)),
    }));

  const addFaq = () => setForm((f) => ({ ...f, faqs: [...f.faqs, { question: "", answer: "" }] }));

  const removeFaq = (index: number) =>
    setForm((f) => ({ ...f, faqs: f.faqs.filter((_, i) => i !== index) }));

  const generateSeo = async () => {
    if (!form.name.trim() || generating) return;
    setGenerating(true);
    try {
      const res = await fetch("/api/admin/tools/generate-seo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: form.name.trim(), description: form.description }),
      });
      const data: unknown = await res.json().catch(() => null);
      if (!res.ok || !isGeneratedSeo(data)) {
        let message = "Could not generate SEO content";
        if (typeof data === "object" && data !== null) {
          const v = data as Record<string, unknown>;
          if (typeof v.error === "string") message = v.error;
        }
        throw new Error(message);
      }
      setForm((f) => ({
        ...f,
        description: data.description,
        metaTitle: data.metaTitle,
        metaDescription: data.metaDescription,
        howTo: data.howTo,
        faqs: data.faqs.map((faq) => ({ question: faq.question, answer: faq.answer })),
      }));
      toast.success("SEO content generated - review and edit before saving");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not generate SEO content");
    } finally {
      setGenerating(false);
    }
  };

  const onOpenChangeSafe = (open: boolean) => {
    if (saving) return;
    setEditorOpen(open);
    if (!open) setEditing(null);
  };

  const save = async () => {
    if (!form.name.trim() || !form.slug.trim()) {
      toast.error("Name and slug are required");
      return;
    }
    if (!form.widget.trim()) {
      toast.error("Widget is required");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        slug: form.slug.trim(),
        description: form.description,
        widget: form.widget,
        howTo: form.howTo,
        metaTitle: form.metaTitle || null,
        metaDescription: form.metaDescription || null,
        directLinkOverride: form.directLinkOverride || null,
        directLinkLabel: form.directLinkLabel || null,
        published: form.published,
        order: form.order,
        faqs: form.faqs
          .filter((f) => f.question.trim() && f.answer.trim())
          .map((f) => ({ question: f.question.trim(), answer: f.answer.trim() })),
      };
      const isEdit = !!editing;
      const res = await fetch(isEdit ? `/api/tools/${editing.id}` : "/api/tools", {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      toast.success("Tool saved");
      await load();
      onOpenChangeSafe(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const togglePublished = async (tool: AdminTool) => {
    try {
      const res = await fetch(`/api/tools/${tool.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ published: !tool.published }),
      });
      if (!res.ok) throw new Error("Update failed");
      setTools((t) => t.map((x) => (x.id === tool.id ? { ...x, published: !x.published } : x)));
      toast.success(tool.published ? "Tool unpublished" : "Tool published");
    } catch {
      toast.error("Failed to update");
    }
  };

  const remove = async () => {
    if (!deleting) return;
    try {
      const res = await fetch(`/api/tools/${deleting.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      toast.success("Tool deleted");
      await load();
    } catch {
      toast.error("Failed to delete");
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-xl font-bold">Tools</CardTitle>
          <CardDescription>Each tool gets its own SEO landing page at /tools/&lt;slug&gt;.</CardDescription>
          <CardAction>
            <Button
              onClick={() => {
                setEditing(null);
                setEditorOpen(true);
              }}
            >
              <Plus className="mr-1 h-4 w-4" /> New Tool
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center p-12 text-muted-foreground">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading…
            </div>
          ) : tools.length === 0 ? (
            <p className="p-12 text-center text-sm text-muted-foreground">
              No tools yet. Create your first one.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Slug</TableHead>
                    <TableHead className="w-[140px]">Widget</TableHead>
                    <TableHead className="w-[120px]">Published</TableHead>
                    <TableHead className="w-[110px] text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tools.map((tool) => (
                    <TableRow key={tool.id}>
                      <TableCell className="max-w-[280px]">
                        <div className="font-medium">{tool.name}</div>
                        <div className="text-xs text-muted-foreground">
                          {tool.faqs.length} FAQ{tool.faqs.length === 1 ? "" : "s"}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-xs text-muted-foreground">/tools/{tool.slug}</div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary">{widgetLabel(tool.widget)}</Badge>
                      </TableCell>
                      <TableCell>
                        <Switch
                          checked={tool.published}
                          onCheckedChange={() => togglePublished(tool)}
                          aria-label="Toggle published"
                        />
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8"
                            onClick={() => {
                              setEditing(tool);
                              setEditorOpen(true);
                            }}
                            aria-label="Edit"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 text-destructive hover:text-destructive"
                            onClick={() => setDeleting(tool)}
                            aria-label="Delete"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Editor dialog */}
      <Dialog open={editorOpen} onOpenChange={onOpenChangeSafe}>
        <DialogContent className="max-h-[92vh] max-w-2xl gap-0 p-0">
          <DialogHeader className="border-b border-border px-6 py-4">
            <DialogTitle>{editing ? "Edit Tool" : "New Tool"}</DialogTitle>
            <DialogDescription>
              Configure the widget, SEO fields and FAQs for this tool&apos;s landing page.
            </DialogDescription>
          </DialogHeader>

          <ScrollArea className="max-h-[70vh] overflow-y-auto">
            <div className="space-y-6 p-6">
              {/* Basics */}
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="tool-name">Name</Label>
                  <Input
                    id="tool-name"
                    value={form.name}
                    onChange={(e) => onNameChange(e.target.value)}
                    placeholder="QR Code Generator"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="tool-slug">Slug (URL)</Label>
                  <Input
                    id="tool-slug"
                    value={form.slug}
                    onChange={(e) => {
                      update("slug", e.target.value);
                      setSlugTouched(true);
                    }}
                    placeholder="auto-generated-slug"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Widget</Label>
                  <Select value={form.widget} onValueChange={(v) => update("widget", v)}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select widget" />
                    </SelectTrigger>
                    <SelectContent>
                      {WIDGET_OPTIONS.map((w) => (
                        <SelectItem key={w.value} value={w.value}>
                          {w.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="tool-description">Description</Label>
                  <Textarea
                    id="tool-description"
                    value={form.description}
                    onChange={(e) => update("description", e.target.value)}
                    rows={2}
                    placeholder="Short summary shown on the landing page"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-6 md:col-span-2">
                  <div className="flex items-center gap-2">
                    <Switch
                      id="tool-published"
                      checked={form.published}
                      onCheckedChange={(v) => update("published", v)}
                    />
                    <Label htmlFor="tool-published">Published</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <Label htmlFor="tool-order">Order</Label>
                    <Input
                      id="tool-order"
                      type="number"
                      min={0}
                      className="w-24"
                      value={form.order}
                      onChange={(e) =>
                        update(
                          "order",
                          e.target.value === "" ? 0 : Math.max(0, Math.floor(Number(e.target.value)) || 0)
                        )
                      }
                    />
                  </div>
                </div>
              </div>

              {/* How-to (Markdown) */}
              <MarkdownEditor value={form.howTo} onChange={(v) => update("howTo", v)} />

              {/* SEO block */}
              <div className="rounded-lg border border-border p-4">
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <Badge variant="secondary">SEO</Badge>
                  <span className="text-sm font-medium">Search &amp; social preview</span>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="ml-auto"
                    onClick={generateSeo}
                    disabled={!form.name.trim() || generating}
                  >
                    {generating ? (
                      <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                    ) : (
                      <Sparkles className="mr-1 h-4 w-4" />
                    )}
                    {generating ? "Generating…" : "Generate SEO with AI"}
                  </Button>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="tool-metaTitle">Meta Title</Label>
                    <Input
                      id="tool-metaTitle"
                      value={form.metaTitle}
                      onChange={(e) => update("metaTitle", e.target.value)}
                      placeholder="Defaults to tool name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="tool-metaDescription">Meta Description</Label>
                    <Textarea
                      id="tool-metaDescription"
                      value={form.metaDescription}
                      onChange={(e) => update("metaDescription", e.target.value)}
                      rows={2}
                      placeholder="Defaults to description"
                    />
                  </div>
                </div>
              </div>

              {/* Direct link override */}
              <div className="rounded-lg border border-border p-4">
                <div className="mb-3 flex items-center gap-2">
                  <Badge variant="secondary">Direct Link Override</Badge>
                  <span className="text-sm font-medium">Optional · per-tool Smart Direct Link</span>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="tool-dl-url">Direct Link URL</Label>
                    <Input
                      id="tool-dl-url"
                      value={form.directLinkOverride}
                      onChange={(e) => update("directLinkOverride", e.target.value)}
                      placeholder="https://... leave empty to use the global link"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="tool-dl-label">Button label</Label>
                    <Input
                      id="tool-dl-label"
                      value={form.directLinkLabel}
                      onChange={(e) => update("directLinkLabel", e.target.value)}
                      placeholder="Download Free Template"
                    />
                  </div>
                </div>
              </div>

              {/* FAQs */}
              <div className="rounded-lg border border-border p-4">
                <div className="mb-3 flex items-center gap-2">
                  <Badge variant="secondary">FAQs</Badge>
                  <span className="text-sm font-medium">Shown on the landing page</span>
                </div>
                {form.faqs.length === 0 && (
                  <p className="mb-3 text-sm text-muted-foreground">
                    No FAQs yet. Add common questions and answers.
                  </p>
                )}
                {form.faqs.length > 0 && (
                  <div className="max-h-64 space-y-3 overflow-y-auto pr-1">
                    {form.faqs.map((faq, index) => (
                      <div
                        key={index}
                        className="space-y-2 rounded-md border border-dashed border-border p-3"
                      >
                        <div className="flex items-center gap-2">
                          <Input
                            value={faq.question}
                            onChange={(e) => updateFaq(index, "question", e.target.value)}
                            placeholder={`Question ${index + 1}`}
                          />
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 shrink-0 text-destructive hover:text-destructive"
                            onClick={() => removeFaq(index)}
                            aria-label="Remove FAQ"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                        <Textarea
                          value={faq.answer}
                          onChange={(e) => updateFaq(index, "answer", e.target.value)}
                          rows={2}
                          placeholder="Answer"
                        />
                      </div>
                    ))}
                  </div>
                )}
                <Button type="button" variant="outline" size="sm" className="mt-3" onClick={addFaq}>
                  <Plus className="mr-1 h-4 w-4" /> Add FAQ
                </Button>
              </div>
            </div>
          </ScrollArea>

          <div className="flex items-center justify-end gap-2 border-t border-border px-6 py-4">
            <Button variant="outline" onClick={() => onOpenChangeSafe(false)}>
              Cancel
            </Button>
            <Button onClick={save} disabled={saving}>
              {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
              {editing ? "Save changes" : "Create tool"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete tool?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes &ldquo;{deleting?.name}&rdquo; and its landing page. This
              action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={remove}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
