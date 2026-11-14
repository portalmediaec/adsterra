"use client";

import * as React from "react";
import { Loader2, Save } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MarkdownEditor } from "./markdown-editor";
import { ImageUpload } from "./image-upload";
import { slugify } from "@/lib/slug";
import { toast } from "sonner";

export interface AdminCategory {
  id: string;
  name: string;
  slug: string;
}

export interface AdminPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  coverImage: string | null;
  published: boolean;
  featured: boolean;
  metaTitle: string | null;
  metaDescription: string | null;
  directLinkOverride: string | null;
  directLinkLabel: string | null;
  categoryId: string | null;
  category: AdminCategory | null;
}

interface PostEditorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  post: AdminPost | null;
  categories: AdminCategory[];
  onSaved: () => void;
}

const EMPTY: Omit<AdminPost, "id" | "category"> = {
  title: "",
  slug: "",
  excerpt: "",
  content: "",
  coverImage: "",
  published: false,
  featured: false,
  metaTitle: "",
  metaDescription: "",
  directLinkOverride: "",
  directLinkLabel: "",
  categoryId: null,
};

export function PostEditor({ open, onOpenChange, post, categories, onSaved }: PostEditorProps) {
  const [form, setForm] = React.useState(() => ({ ...EMPTY, id: "", category: null }) as AdminPost);
  const [autoSlug, setAutoSlug] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    if (post) {
      setForm(post);
      setAutoSlug(false);
    } else {
      setForm({ ...EMPTY, id: "", category: null } as AdminPost);
      setAutoSlug(true);
    }
  }, [post, open]);

  const update = <K extends keyof AdminPost>(key: K, value: AdminPost[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const onTitleChange = (title: string) => {
    update("title", title);
    if (autoSlug) update("slug", slugify(title));
  };

  const save = async () => {
    if (!form.title.trim()) {
      toast.error("Title is required");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: form.title,
        slug: form.slug,
        excerpt: form.excerpt || null,
        content: form.content,
        coverImage: form.coverImage || null,
        published: form.published,
        featured: form.featured,
        metaTitle: form.metaTitle || null,
        metaDescription: form.metaDescription || null,
        directLinkOverride: form.directLinkOverride || null,
        directLinkLabel: form.directLinkLabel || null,
        categoryId: form.categoryId || null,
      };
      const isEdit = !!form.id;
      const res = await fetch(isEdit ? `/api/posts/${form.id}` : "/api/posts", {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      toast.success(isEdit ? "Article updated" : "Article created");
      onSaved();
      onOpenChange(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-5xl gap-0 p-0">
        <DialogHeader className="border-b border-border px-6 py-4">
          <DialogTitle>{post ? "Edit Article" : "New Article"}</DialogTitle>
          <DialogDescription>
            Write the article in Markdown. SEO fields and per-article direct link are optional.
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="max-h-[70vh]">
          <div className="space-y-6 p-6">
            {/* Basics */}
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="title">Title</Label>
                <Input id="title" value={form.title} onChange={(e) => onTitleChange(e.target.value)} placeholder="An engaging title" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="slug">Slug (URL)</Label>
                <Input id="slug" value={form.slug} onChange={(e) => { update("slug", e.target.value); setAutoSlug(false); }} placeholder="auto-generated-slug" />
              </div>
              <div className="space-y-2">
                <Label>Category</Label>
                <Select
                  value={form.categoryId || "none"}
                  onValueChange={(v) => update("categoryId", v === "none" ? null : v)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Uncategorized</SelectItem>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="excerpt">Excerpt</Label>
                <Input id="excerpt" value={form.excerpt || ""} onChange={(e) => update("excerpt", e.target.value)} placeholder="Short summary shown in cards and meta description fallback" />
              </div>
              <div className="md:col-span-2">
                <ImageUpload value={form.coverImage || ""} onChange={(url) => update("coverImage", url)} />
              </div>
            </div>

            {/* Content */}
            <MarkdownEditor value={form.content} onChange={(v) => update("content", v)} />

            {/* SEO block */}
            <div className="rounded-lg border border-border p-4">
              <div className="mb-3 flex items-center gap-2">
                <Badge variant="secondary">SEO</Badge>
                <span className="text-sm font-medium">Search & social preview</span>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="metaTitle">Meta Title</Label>
                  <Input id="metaTitle" value={form.metaTitle || ""} onChange={(e) => update("metaTitle", e.target.value)} placeholder="Defaults to article title" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="metaDescription">Meta Description</Label>
                  <Textarea id="metaDescription" value={form.metaDescription || ""} onChange={(e) => update("metaDescription", e.target.value)} rows={2} placeholder="Defaults to excerpt" />
                </div>
              </div>
            </div>

            {/* Direct link override */}
            <div className="rounded-lg border border-border p-4">
              <div className="mb-3 flex items-center gap-2">
                <Badge variant="secondary">Direct Link Override</Badge>
                <span className="text-sm font-medium">Optional · per-article Smart Direct Link</span>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="dl-url">Direct Link URL</Label>
                  <Input id="dl-url" value={form.directLinkOverride || ""} onChange={(e) => update("directLinkOverride", e.target.value)} placeholder="https://smart-direct-link.example/…" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="dl-label">Button label</Label>
                  <Input id="dl-label" value={form.directLinkLabel || ""} onChange={(e) => update("directLinkLabel", e.target.value)} placeholder="Download Free Template" />
                </div>
              </div>
            </div>

            {/* Flags */}
            <div className="flex flex-wrap gap-6">
              <div className="flex items-center gap-2">
                <Switch checked={form.published} onCheckedChange={(v) => update("published", v)} id="published" />
                <Label htmlFor="published">Published</Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch checked={form.featured} onCheckedChange={(v) => update("featured", v)} id="featured" />
                <Label htmlFor="featured">Featured</Label>
              </div>
            </div>
          </div>
        </ScrollArea>

        <div className="flex items-center justify-end gap-2 border-t border-border px-6 py-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={save} disabled={saving}>
            {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            {post ? "Save changes" : "Create article"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
