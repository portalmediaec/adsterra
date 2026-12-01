"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { FileText, Megaphone, Settings as SettingsIcon, LogOut, ExternalLink, Plus, Loader2, Wrench, BookOpen } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { CmsManager } from "./cms-manager";
import { ToolsManager } from "./tools-manager";
import { BooksManager } from "./books-manager";
import { AdManager } from "./ad-manager";
import { AdsterraConnection } from "./adsterra-connection";
import { SettingsManager } from "./settings-manager";
import type { AdminCategory } from "./post-editor";
import { slugify } from "@/lib/slug";

export function AdminDashboard({ siteName, email }: { siteName: string; email: string }) {
  const router = useRouter();
  const [categories, setCategories] = React.useState<AdminCategory[]>([]);
  const [newCat, setNewCat] = React.useState("");
  const [adding, setAdding] = React.useState(false);

  const loadCategories = React.useCallback(async () => {
    const res = await fetch("/api/categories");
    const data = await res.json();
    setCategories(
      (data.categories || []).map((c: AdminCategory & { postCount?: number }) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
      }))
    );
  }, []);

  React.useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const addCategory = async () => {
    if (!newCat.trim()) return;
    setAdding(true);
    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newCat.trim(), slug: slugify(newCat) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed");
      setNewCat("");
      await loadCategories();
      toast.success("Category added");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    } finally {
      setAdding(false);
    }
  };

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-muted/20">
      <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 md:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-sm font-black text-primary-foreground">
              {siteName.charAt(0).toUpperCase()}
            </span>
            <div className="leading-tight">
              <p className="text-sm font-semibold">{siteName} · Admin</p>
              <p className="text-xs text-muted-foreground">{email}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm">
              <Link href="/" target="_blank">
                <ExternalLink className="mr-1 h-4 w-4" /> View site
              </Link>
            </Button>
            <Button variant="ghost" size="sm" onClick={logout}>
              <LogOut className="mr-1 h-4 w-4" /> Sign out
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 md:px-6">
        <Tabs defaultValue="content">
          <TabsList className="mb-6 grid w-full grid-cols-3 gap-1 sm:inline-flex sm:w-auto">
            <TabsTrigger value="content">
              <FileText className="mr-2 h-4 w-4" /> Content
            </TabsTrigger>
            <TabsTrigger value="tools">
              <Wrench className="mr-2 h-4 w-4" /> Tools
            </TabsTrigger>
            <TabsTrigger value="books">
              <BookOpen className="mr-2 h-4 w-4" /> Books
            </TabsTrigger>
            <TabsTrigger value="ads">
              <Megaphone className="mr-2 h-4 w-4" /> Ads
            </TabsTrigger>
            <TabsTrigger value="settings">
              <SettingsIcon className="mr-2 h-4 w-4" /> Settings
            </TabsTrigger>
          </TabsList>

          <TabsContent value="content" className="space-y-6">
            <CmsManager categories={categories} />

            {/* Quick category management */}
            <div className="rounded-lg border border-border p-4">
              <h3 className="mb-3 text-sm font-semibold">Categories</h3>
              <div className="mb-3 flex flex-wrap gap-2">
                {categories.length === 0 && (
                  <span className="text-xs text-muted-foreground">No categories yet.</span>
                )}
                {categories.map((c) => (
                  <Badge key={c.id} variant="secondary">{c.name}</Badge>
                ))}
              </div>
              <div className="flex gap-2">
                <Input
                  value={newCat}
                  onChange={(e) => setNewCat(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addCategory()}
                  placeholder="New category name"
                  className="max-w-xs"
                />
                <Button onClick={addCategory} size="sm" disabled={adding}>
                  {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                </Button>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="tools">
            <ToolsManager />
          </TabsContent>

          <TabsContent value="books">
            <BooksManager />
          </TabsContent>

          <TabsContent value="ads" className="space-y-6">
            <AdsterraConnection />
            <AdManager />
          </TabsContent>

          <TabsContent value="settings">
            <SettingsManager />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
