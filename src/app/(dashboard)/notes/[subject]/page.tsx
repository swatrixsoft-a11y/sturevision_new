"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ChevronLeft, Lock, FileText, Sparkles, Loader2 } from "lucide-react";

interface ChapterEntry {
  id: string;
  chapter: string;
  title: string;
  type: "pdf" | "ai_text";
}

interface SubjectResponse {
  subject: string;
  locked: boolean;
  grades: string[];
  chaptersByGrade: Record<string, ChapterEntry[]>;
}

export default function SubjectNotesPage() {
  const params = useParams<{ subject: string }>();
  const subject = decodeURIComponent(params.subject);
  const [data, setData] = useState<SubjectResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/notes?subject=${encodeURIComponent(subject)}`)
      .then((res) => res.json())
      .then(setData)
      .finally(() => setLoading(false));
  }, [subject]);

  if (loading || !data) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="animate-spin text-violet-600" size={28} />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <Link href="/notes" className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-700 text-sm">
        <ChevronLeft size={16} /> All subjects
      </Link>

      <h1 className="text-2xl font-bold text-slate-900">{subject} Notes</h1>

      {data.locked ? (
        <div className="rounded-2xl border border-black/5 bg-black/[0.02] p-8 text-center">
          <Lock className="mx-auto text-slate-500 mb-3" size={28} />
          <p className="text-slate-700 font-medium">This subject is locked</p>
          <p className="text-slate-500 text-sm mt-1">
            Go back and unlock it to see chapters for classes {data.grades[0]}–{data.grades[data.grades.length - 1]}.
          </p>
          <Link
            href="/notes"
            className="inline-block mt-4 px-4 py-2 rounded-lg bg-violet-600 text-white text-sm font-medium"
          >
            Back to unlock
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {data.grades.map((grade) => {
            const chapters = data.chaptersByGrade[grade] || [];
            if (chapters.length === 0) return null;
            return (
              <div key={grade} className="rounded-2xl border border-black/5 bg-black/[0.02] p-4">
                <p className="text-slate-600 text-xs font-semibold uppercase tracking-wide mb-3">
                  Class {grade}
                </p>
                <div className="space-y-2">
                  {chapters.map((c) => (
                    <Link
                      key={c.id}
                      href={`/notes/${encodeURIComponent(subject)}/${grade}/${c.id}`}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-black/5 transition-all"
                    >
                      {c.type === "pdf" ? (
                        <FileText size={16} className="text-slate-500 flex-shrink-0" />
                      ) : (
                        <Sparkles size={16} className="text-violet-600 flex-shrink-0" />
                      )}
                      <span className="text-slate-800 text-sm">{c.title}</span>
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
          {Object.values(data.chaptersByGrade).every((c) => c.length === 0) && (
            <p className="text-slate-500 text-sm text-center py-12">
              No notes published for {subject} yet — check back soon.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
