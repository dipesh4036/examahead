"use client";

import * as React from "react";
import { CheckCircle2, FileCheck2, Plus, Trash2 } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Badge } from "@/components/reui/badge";
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";

export interface DocumentChecklistItemDto {
  id: string;
  category: string;
  title: string;
  status: "ready" | "needs_renewal" | "missing";
  expiryDateIso: string | null;
  note: string;
}

export function DocumentsChecklistClient({
  initialItems,
}: {
  initialItems: DocumentChecklistItemDto[];
}) {
  const [items, setItems] = React.useState(initialItems);
  const [title, setTitle] = React.useState("");
  const [category, setCategory] = React.useState("Identity");
  const [status, setStatus] = React.useState<DocumentChecklistItemDto["status"]>("ready");
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/workspace/documents", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          category,
          title: title.trim(),
          status,
          note: "",
        }),
      });
      const data = (await res.json()) as { item?: DocumentChecklistItemDto; error?: string };
      if (!res.ok || !data.item) {
        setError(data.error ?? "Failed to save document item.");
        return;
      }
      setItems((prev) => [data.item!, ...prev]);
      setTitle("");
    } catch {
      setError("Network error while adding document item.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    setError(null);
    try {
      const res = await fetch(`/api/workspace/documents?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        setError("Failed to remove document item.");
        return;
      }
      setItems((prev) => prev.filter((item) => item.id !== id));
    } catch {
      setError("Network error while deleting document item.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <Badge variant="primary-light">Workspace</Badge>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Document Checklist
        </h1>
        <p className="text-sm text-muted-foreground">
          Track certificates and verification documents required for Gujarat
          recruitment forms. (Personal status tracking only — no files uploaded.)
        </p>
      </div>

      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <Frame>
        <FrameHeader>
          <FrameTitle>Add Document Item</FrameTitle>
          <FrameDescription>
            Example: Caste Certificate, Non-Creamy Layer, EWS, CCC Certificate.
          </FrameDescription>
        </FrameHeader>
        <FramePanel>
          <form onSubmit={handleAdd} className="grid gap-3 sm:grid-cols-4">
            <input
              type="text"
              required
              placeholder="Document title..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="min-h-11 rounded-md border border-border bg-card px-3 text-base text-foreground sm:col-span-2 sm:text-sm"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label="Document category"
              className="min-h-11 rounded-md border border-border bg-card px-3 text-base text-foreground sm:text-sm"
            >
              <option value="Identity">Identity</option>
              <option value="Category">Category / EWS / SEBC</option>
              <option value="Education">Education / Marksheets</option>
              <option value="Computer">Computer (CCC)</option>
              <option value="Other">Other</option>
            </select>
            <div className="flex gap-2">
              <select
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as DocumentChecklistItemDto["status"])
                }
                aria-label="Document status"
                className="min-h-11 min-w-0 flex-1 rounded-md border border-border bg-card px-2 text-base text-foreground sm:text-sm"
              >
                <option value="ready">Ready</option>
                <option value="needs_renewal">Needs renewal</option>
                <option value="missing">Missing</option>
              </select>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex min-h-11 items-center gap-1 rounded-md bg-primary px-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Add</span>
              </button>
            </div>
          </form>
        </FramePanel>
      </Frame>

      <Frame>
        <FrameHeader>
          <FrameTitle>Your Checklist ({items.length})</FrameTitle>
        </FrameHeader>
        <FramePanel>
          {items.length === 0 ? (
            <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
              <FileCheck2 className="h-4 w-4" aria-hidden="true" />
              <span>No document items added yet.</span>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-primary" aria-hidden="true" />
                      <span className="font-medium text-foreground">{item.title}</span>
                      <Badge variant="outline">{item.category}</Badge>
                      <Badge
                        variant={
                          item.status === "ready"
                            ? "success-light"
                            : item.status === "needs_renewal"
                              ? "warning-light"
                              : "destructive-light"
                        }
                      >
                        {item.status.replace("_", " ")}
                      </Badge>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    aria-label={`Remove ${item.title}`}
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border border-border text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </FramePanel>
      </Frame>
    </div>
  );
}
