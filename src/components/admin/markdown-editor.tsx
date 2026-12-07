"use client";

import * as React from "react";
import Markdown from "react-markdown";
import { Eye, Pencil, Columns2 } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface MarkdownEditorProps {
  value: string;
  onChange: (value: string) => void;
}

type View = "edit" | "preview" | "split";

export function MarkdownEditor({ value, onChange }: MarkdownEditorProps) {
  const [view, setView] = React.useState<View>("split");

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium">Content (Markdown)</span>
        <div className="flex gap-1">
          <Button size="sm" type="button" variant={view === "edit" ? "default" : "ghost"} onClick={() => setView("edit")}>
            <Pencil className="h-3 w-3" />
          </Button>
          <Button size="sm" type="button" variant={view === "split" ? "default" : "ghost"} onClick={() => setView("split")}>
            <Columns2 className="h-3 w-3" />
          </Button>
          <Button size="sm" type="button" variant={view === "preview" ? "default" : "ghost"} onClick={() => setView("preview")}>
            <Eye className="h-3 w-3" />
          </Button>
        </div>
      </div>

      <div className={cn("grid gap-3", view === "split" && "md:grid-cols-2")}>
        {(view === "edit" || view === "split") && (
          <Textarea
            value={value}
            onChange={(e) => onChange(e.target.value)}
            rows={18}
            className="font-mono-code resize-y text-sm"
            placeholder={"Write your article in Markdown…\n\n# Heading\n\nParagraph text.\n\n- list item"}
          />
        )}
        {(view === "preview" || view === "split") && (
          <div className="prose prose-sm max-w-none overflow-y-auto rounded-md border border-border bg-background p-4 dark:prose-invert">
            {value.trim() ? (
              <Markdown>{value}</Markdown>
            ) : (
              <p className="text-muted-foreground">Live preview will appear here.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
