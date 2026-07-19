"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useDropzone } from "react-dropzone";
import toast from "react-hot-toast";
import { ChevronLeft, Upload, Sparkles, Loader2 } from "lucide-react";
import Link from "next/link";
import { cn } from "@/utils/cn";
import { NOTES_GRADES, NOTES_SUBJECTS_BY_BAND, getNotesBandForGrade } from "@/types";

type Tab = "pdf" | "ai";

export default function NewNotePage() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("pdf");
  const [grade, setGrade] = useState("10");
  const [subject, setSubject] = useState("");
  const [chapter, setChapter] = useState("");
  const [title, setTitle] = useState("");
  const [board, setBoard] = useState("CBSE");
  const [file, setFile] = useState<File | null>(null);
  const [aiContent, setAiContent] = useState("");
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);

  const subjectsForGrade = NOTES_SUBJECTS_BY_BAND[getNotesBandForGrade(grade)] || [];

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: { "application/pdf": [".pdf"] },
    maxFiles: 1,
    maxSize: 10 * 1024 * 1024,
    onDrop: (accepted) => setFile(accepted[0] || null),
  });

  async function handleGenerate() {
    if (!grade || !subject || !chapter) {
      toast.error("Fill class, subject and chapter first");
      return;
    }
    setGenerating(true);
    setAiContent("");
    try {
      const res = await fetch("/api/admin/notes/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ grade, subject, chapter, board }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Generation failed");
      setAiContent(json.content);
    } catch (err: any) {
      toast.error(err.message || "Something went wrong");
    } finally {
      setGenerating(false);
    }
  }

  async function handleSaveAi() {
    if (!aiContent.trim()) {
      toast.error("Generate content first");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/admin/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          grade,
          subject,
          chapter,
          title: title || chapter,
          aiContent,
          generatedByModel: "llama-3.1-8b-instant",
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Save failed");
      toast.success("Saved as draft");
      router.push("/admin/notes");
    } catch (err: any) {
      toast.error(err.message || "Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  async function handleUploadPdf() {
    if (!file || !grade || !subject || !chapter) {
      toast.error("Fill all fields and choose a PDF");
      return;
    }
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("grade", grade);
      formData.append("subject", subject);
      formData.append("chapter", chapter);
      formData.append("title", title || chapter);

      const res = await fetch("/api/admin/notes/upload", { method: "POST", body: formData });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Upload failed");
      toast.success("Saved as draft");
      router.push("/admin/notes");
    } catch (err: any) {
      toast.error(err.message || "Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <Link href="/admin/notes" className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-700 text-sm">
        <ChevronLeft size={16} /> Notes
      </Link>

      <h1 className="text-xl font-bold text-slate-900">New note</h1>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-slate-500 text-xs">Class</label>
          <select
            value={grade}
            onChange={(e) => {
              setGrade(e.target.value);
              setSubject("");
            }}
            className="w-full mt-1 bg-paper-panel border border-black/10 rounded-lg px-3 py-2 text-sm text-slate-800"
          >
            {NOTES_GRADES.map((g) => (
              <option key={g} value={g}>
                Class {g}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-slate-500 text-xs">Board</label>
          <select
            value={board}
            onChange={(e) => setBoard(e.target.value)}
            className="w-full mt-1 bg-paper-panel border border-black/10 rounded-lg px-3 py-2 text-sm text-slate-800"
          >
            <option>CBSE</option>
            <option>ICSE</option>
            <option>STATE</option>
          </select>
        </div>
        <div>
          <label className="text-slate-500 text-xs">Subject</label>
          <select
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full mt-1 bg-paper-panel border border-black/10 rounded-lg px-3 py-2 text-sm text-slate-800"
          >
            <option value="">Choose…</option>
            {subjectsForGrade.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-slate-500 text-xs">Chapter</label>
          <input
            value={chapter}
            onChange={(e) => setChapter(e.target.value)}
            placeholder="e.g. Light — Reflection and Refraction"
            className="w-full mt-1 bg-paper-panel border border-black/10 rounded-lg px-3 py-2 text-sm text-slate-800"
          />
        </div>
        <div className="col-span-2">
          <label className="text-slate-500 text-xs">Title (optional, defaults to chapter)</label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full mt-1 bg-paper-panel border border-black/10 rounded-lg px-3 py-2 text-sm text-slate-800"
          />
        </div>
      </div>

      <div className="flex gap-2 border-b border-black/5">
        {(["pdf", "ai"] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              "px-4 py-2 text-sm font-medium border-b-2 -mb-px",
              tab === t ? "border-violet-500 text-violet-500" : "border-transparent text-slate-500"
            )}
          >
            {t === "pdf" ? "Upload PDF" : "AI Generate"}
          </button>
        ))}
      </div>

      {tab === "pdf" ? (
        <div className="space-y-4">
          <div
            {...getRootProps()}
            className={cn(
              "rounded-2xl border-2 border-dashed p-8 text-center cursor-pointer transition-colors",
              isDragActive ? "border-violet-500 bg-violet-500/5" : "border-black/10"
            )}
          >
            <input {...getInputProps()} />
            <Upload className="mx-auto text-slate-500 mb-2" size={24} />
            <p className="text-slate-600 text-sm">
              {file ? file.name : "Drop a PDF here, or click to choose (max 10MB)"}
            </p>
          </div>
          <button
            onClick={handleUploadPdf}
            disabled={saving}
            className="px-4 py-2 rounded-lg bg-violet-600 text-white text-sm font-medium disabled:opacity-50"
          >
            {saving ? "Uploading…" : "Save as draft"}
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <button
            onClick={handleGenerate}
            disabled={generating}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-600/20 border border-violet-500/20 text-violet-500 text-sm font-medium disabled:opacity-50"
          >
            {generating ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
            {generating ? "Generating…" : "Generate with AI"}
          </button>

          {aiContent && (
            <>
              <textarea
                value={aiContent}
                onChange={(e) => setAiContent(e.target.value)}
                rows={16}
                className="w-full bg-paper-panel border border-black/10 rounded-lg px-3 py-2 text-sm text-slate-800 font-mono"
              />
              <button
                onClick={handleSaveAi}
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-violet-600 text-white text-sm font-medium disabled:opacity-50"
              >
                {saving ? "Saving…" : "Save as draft"}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
