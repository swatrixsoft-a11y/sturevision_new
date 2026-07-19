"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ChevronLeft, Download, Loader2, Lock } from "lucide-react";

interface NoteContent {
  type: "pdf" | "ai_text";
  title: string;
  chapter: string;
  aiContent?: string;
  downloadUrl?: string;
}

// Minimal markdown-lite renderer for AI-generated notes — headings, bullets,
// and bold. Avoids pulling in a markdown dependency for a fairly simple shape.
function MarkdownLite({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <div className="space-y-2 text-slate-700 text-sm leading-relaxed">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return null;
        const bold = (s: string) =>
          s.split(/(\*\*[^*]+\*\*)/g).map((part, j) =>
            part.startsWith("**") && part.endsWith("**") ? (
              <strong key={j} className="text-slate-900 font-semibold">
                {part.slice(2, -2)}
              </strong>
            ) : (
              part
            )
          );

        if (trimmed.startsWith("### ")) {
          return (
            <h4 key={i} className="text-slate-800 font-semibold text-sm mt-4">
              {bold(trimmed.slice(4))}
            </h4>
          );
        }
        if (trimmed.startsWith("## ")) {
          return (
            <h3 key={i} className="text-slate-900 font-semibold text-base mt-5">
              {bold(trimmed.slice(3))}
            </h3>
          );
        }
        if (trimmed.startsWith("# ")) {
          return (
            <h2 key={i} className="text-slate-900 font-bold text-lg mt-5">
              {bold(trimmed.slice(2))}
            </h2>
          );
        }
        if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
          return (
            <div key={i} className="flex gap-2 pl-2">
              <span className="text-violet-600">•</span>
              <span>{bold(trimmed.slice(2))}</span>
            </div>
          );
        }
        return <p key={i}>{bold(trimmed)}</p>;
      })}
    </div>
  );
}

export default function NoteViewerPage() {
  const params = useParams<{ subject: string; grade: string; id: string }>();
  const subject = decodeURIComponent(params.subject);
  const [note, setNote] = useState<NoteContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/notes/${params.id}`)
      .then(async (res) => {
        if (res.status === 403) {
          setLocked(true);
          return null;
        }
        return res.json();
      })
      .then((json) => json && setNote(json))
      .finally(() => setLoading(false));
  }, [params.id]);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <Link
        href={`/notes/${encodeURIComponent(subject)}`}
        className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-700 text-sm"
      >
        <ChevronLeft size={16} /> {subject}
      </Link>

      {loading ? (
        <div className="flex items-center justify-center py-24">
          <Loader2 className="animate-spin text-violet-600" size={28} />
        </div>
      ) : locked ? (
        <div className="rounded-2xl border border-black/5 bg-black/[0.02] p-8 text-center">
          <Lock className="mx-auto text-slate-500 mb-3" size={28} />
          <p className="text-slate-700 font-medium">This subject is locked</p>
          <Link
            href="/notes"
            className="inline-block mt-4 px-4 py-2 rounded-lg bg-violet-600 text-white text-sm font-medium"
          >
            Back to unlock
          </Link>
        </div>
      ) : note ? (
        <div className="rounded-2xl border border-black/5 bg-black/[0.02] p-6">
          <h1 className="text-xl font-bold text-slate-900 mb-1">{note.title}</h1>
          <p className="text-slate-500 text-xs mb-5">
            Class {params.grade} · {subject} · {note.chapter}
          </p>

          {note.type === "ai_text" ? (
            <MarkdownLite text={note.aiContent || ""} />
          ) : (
            <a
              href={note.downloadUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-violet-600 text-white text-sm font-medium"
            >
              <Download size={16} /> View / Download PDF
            </a>
          )}
        </div>
      ) : (
        <p className="text-slate-500 text-sm text-center py-12">Notes not found.</p>
      )}
    </div>
  );
}
