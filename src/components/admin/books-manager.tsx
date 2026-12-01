"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  BookOpen,
  Download,
  Eye,
  FileText,
  Loader2,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ImageUpload } from "./image-upload";
import { BookCover } from "@/components/site/book-cover";
import { formatFileSize, MAX_PDF_SIZE } from "@/lib/books";

export interface AdminBook {
  id: string;
  slug: string;
  title: string;
  author: string | null;
  category: string | null;
  language: string;
  pages: number | null;
  coverImage: string | null;
  fileName: string;
  fileSize: number;
  externalUrl: string | null;
  views: number;
  downloads: number;
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

interface BookForm {
  title: string;
  author: string;
  category: string;
  language: string;
  pages: string;
  description: string;
  coverImage: string;
  externalUrl: string;
  published: boolean;
  file: File | null;
}

const EMPTY_FORM: BookForm = {
  title: "",
  author: "",
  category: "",
  language: "es",
  pages: "",
  description: "",
  coverImage: "",
  externalUrl: "",
  published: false,
  file: null,
};

export function BooksManager() {
  const [books, setBooks] = React.useState<AdminBook[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<AdminBook | null>(null);
  const [form, setForm] = React.useState<BookForm>(EMPTY_FORM);
  const [deleting, setDeleting] = React.useState<AdminBook | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/books");
      const data = await res.json();
      setBooks(data.books || []);
    } catch {
      toast.error("Failed to load books");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setDialogOpen(true);
  };

  const openEdit = (book: AdminBook) => {
    setEditing(book);
    setForm({
      title: book.title,
      author: book.author || "",
      category: book.category || "",
      language: book.language || "es",
      pages: book.pages != null ? String(book.pages) : "",
      description: "",
      coverImage: book.coverImage || "",
      externalUrl: book.externalUrl || "",
      published: book.published,
      file: null,
    });
    setDialogOpen(true);
  };

  const setField = <K extends keyof BookForm>(key: K, value: BookForm[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
  };

  const submit = async () => {
    if (!form.title.trim()) {
      toast.error("Title is required");
      return;
    }
    if (!editing && !form.file && !form.externalUrl.trim()) {
      toast.error("Upload a PDF or provide an external URL");
      return;
    }
    if (form.file) {
      if (form.file.size > MAX_PDF_SIZE) {
        toast.error("PDF exceeds the 25 MB limit");
        return;
      }
      const isPdf =
        form.file.type === "application/pdf" ||
        (form.file.type === "application/octet-stream" && form.file.name.toLowerCase().endsWith(".pdf"));
      if (!isPdf) {
        toast.error("Only PDF files are allowed");
        return;
      }
    }

    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("title", form.title.trim());
      fd.append("author", form.author.trim());
      fd.append("category", form.category.trim());
      fd.append("language", form.language);
      fd.append("pages", form.pages.trim());
      fd.append("description", form.description.trim());
      fd.append("coverImage", form.coverImage.trim());
      fd.append("externalUrl", form.externalUrl.trim());
      fd.append("published", String(form.published));
      if (form.file) fd.append("file", form.file);
      if (editing && !form.file) fd.append("removeFile", String(!editing.fileSize && !!form.externalUrl.trim()));

      const res = await fetch(editing ? `/api/admin/books/${editing.id}` : "/api/admin/books", {
        method: editing ? "PUT" : "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save");

      toast.success(editing ? "Book updated" : "Book created");
      setDialogOpen(false);
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const togglePublished = async (book: AdminBook, published: boolean) => {
    setBooks((prev) => prev.map((b) => (b.id === book.id ? { ...b, published } : b)));
    const res = await fetch(`/api/admin/books/${book.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ published }),
    });
    if (!res.ok) {
      setBooks((prev) => prev.map((b) => (b.id === book.id ? { ...b, published: !published } : b)));
      toast.error("Failed to update status");
    } else {
      toast.success(published ? "Book published" : "Moved to drafts");
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    const res = await fetch(`/api/admin/books/${deleting.id}`, { method: "DELETE" });
    if (!res.ok) {
      toast.error("Failed to delete");
    } else {
      toast.success("Book deleted");
      setBooks((prev) => prev.filter((b) => b.id !== deleting.id));
    }
    setDeleting(null);
  };

  const totals = React.useMemo(
    () => ({
      total: books.length,
      published: books.filter((b) => b.published).length,
      views: books.reduce((acc, b) => acc + b.views, 0),
      downloads: books.reduce((acc, b) => acc + b.downloads, 0),
    }),
    [books]
  );

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">Books</p>
          <p className="mt-1 text-2xl font-bold">{totals.total}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">Published</p>
          <p className="mt-1 text-2xl font-bold">{totals.published}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">Total reads</p>
          <p className="mt-1 text-2xl font-bold">{totals.views}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">Downloads</p>
          <p className="mt-1 text-2xl font-bold">{totals.downloads}</p>
        </Card>
      </div>

      {/* Toolbar */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold">PDF Books</h3>
          <p className="text-sm text-muted-foreground">
            Upload, publish and track your digital library. Books appear at <code className="rounded bg-muted px-1">/books</code>.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="mr-2 h-4 w-4" /> Add book
        </Button>
      </div>

      {/* List */}
      {loading ? (
        <div className="flex items-center justify-center rounded-xl border border-border/60 py-16">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : books.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border/60 py-16 text-center">
          <BookOpen className="mb-3 h-10 w-10 text-muted-foreground/50" />
          <p className="font-medium">No books yet</p>
          <p className="mt-1 text-sm text-muted-foreground">Upload your first PDF to start the library.</p>
          <Button onClick={openCreate} className="mt-4" size="sm">
            <Plus className="mr-2 h-4 w-4" /> Add book
          </Button>
        </div>
      ) : (
        <div className="scroll-area max-h-96 space-y-3 overflow-y-auto pr-1">
          {books.map((book) => (
            <Card key={book.id} className="p-4">
              <div className="flex flex-wrap items-center gap-4">
                <BookCover
                  slug={book.slug}
                  title={book.title}
                  coverImage={book.coverImage}
                  className="h-16 w-12 shrink-0 rounded border border-border/60"
                  sizesClass="text-xs"
                />
                <div className="min-w-[180px] flex-1">
                  <div className="flex items-center gap-2">
                    <p className="line-clamp-1 font-semibold">{book.title}</p>
                    {book.published ? (
                      <Badge className="shrink-0">Live</Badge>
                    ) : (
                      <Badge variant="outline" className="shrink-0">Draft</Badge>
                    )}
                  </div>
                  <p className="mt-0.5 line-clamp-1 text-sm text-muted-foreground">
                    {book.author || "No author"} · {book.category || "Uncategorized"} ·{" "}
                    {book.externalUrl && !book.fileSize ? "external link" : formatFileSize(book.fileSize)}
                  </p>
                  <p className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><Eye className="h-3 w-3" /> {book.views}</span>
                    <span className="flex items-center gap-1"><Download className="h-3 w-3" /> {book.downloads}</span>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="mr-2 flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">{book.published ? "Published" : "Draft"}</span>
                    <Switch
                      checked={book.published}
                      onCheckedChange={(v) => togglePublished(book, v)}
                      aria-label={`Toggle publish for ${book.title}`}
                    />
                  </div>
                  <Button asChild variant="ghost" size="icon" aria-label="View public page">
                    <Link href={`/books/${book.slug}`} target="_blank">
                      <BookOpen className="h-4 w-4" />
                    </Link>
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => openEdit(book)}
                    aria-label="Edit book"
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-destructive hover:text-destructive"
                    onClick={() => setDeleting(book)}
                    aria-label="Delete book"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Create / edit dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit book" : "Add a new book"}</DialogTitle>
            <DialogDescription>
              {editing
                ? "Update metadata or replace the PDF file."
                : "Upload a PDF and fill in the details. Leave it as draft until you are ready to publish."}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="book-title">Title *</Label>
                <Input
                  id="book-title"
                  value={form.title}
                  onChange={(e) => setField("title", e.target.value)}
                  placeholder="e.g. Guía práctica de finanzas personales"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="book-author">Author</Label>
                <Input
                  id="book-author"
                  value={form.author}
                  onChange={(e) => setField("author", e.target.value)}
                  placeholder="e.g. John Doe"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="book-category">Category</Label>
                <Input
                  id="book-category"
                  value={form.category}
                  onChange={(e) => setField("category", e.target.value)}
                  placeholder="e.g. Negocios"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Language</Label>
                <Select value={form.language} onValueChange={(v) => setField("language", v)}>
                  <SelectTrigger aria-label="Book language">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="es">Español</SelectItem>
                    <SelectItem value="en">English</SelectItem>
                    <SelectItem value="pt">Português</SelectItem>
                    <SelectItem value="fr">Français</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="book-pages">Pages</Label>
                <Input
                  id="book-pages"
                  type="number"
                  min={1}
                  value={form.pages}
                  onChange={(e) => setField("pages", e.target.value)}
                  placeholder="120"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="book-description">Description</Label>
              <Textarea
                id="book-description"
                rows={4}
                value={form.description}
                onChange={(e) => setField("description", e.target.value)}
                placeholder="Short summary shown on the book page (great for SEO)."
              />
            </div>

            <div className="space-y-1.5">
              <Label>PDF file</Label>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf,.pdf"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) setField("file", f);
                  e.target.value = "";
                }}
              />
              <div className="flex items-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <FileText className="mr-2 h-4 w-4" />
                  {form.file ? "Change PDF" : "Choose PDF"}
                </Button>
                <span className="text-xs text-muted-foreground">
                  {form.file
                    ? `${form.file.name} · ${formatFileSize(form.file.size)}`
                    : editing
                      ? `Current: ${editing.externalUrl && !editing.fileSize ? "external link" : formatFileSize(editing.fileSize)} (keep unless replaced)`
                      : "Max 25 MB · .pdf"}
                </span>
              </div>
            </div>

            {!form.file && (
              <div className="space-y-1.5">
                <Label htmlFor="book-external">…or external PDF URL</Label>
                <Input
                  id="book-external"
                  value={form.externalUrl}
                  onChange={(e) => setField("externalUrl", e.target.value)}
                  placeholder="https://example.com/book.pdf"
                />
                <p className="text-xs text-muted-foreground">
                  Use this for large files (over 25 MB) hosted elsewhere.
                </p>
              </div>
            )}

            <ImageUpload
              value={form.coverImage}
              onChange={(url) => setField("coverImage", url)}
              label="Cover image (optional)"
            />

            <div className="flex items-center justify-between rounded-lg border border-border/60 p-3">
              <div>
                <Label htmlFor="book-published">Publish now</Label>
                <p className="text-xs text-muted-foreground">
                  Published books are public at /books and included in the sitemap.
                </p>
              </div>
              <Switch
                id="book-published"
                checked={form.published}
                onCheckedChange={(v) => setField("published", v)}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={submit} disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {editing ? "Save changes" : "Create book"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <AlertDialog open={!!deleting} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete "{deleting?.title}"?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the book and its PDF from the library. This action cannot
              be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={confirmDelete}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
