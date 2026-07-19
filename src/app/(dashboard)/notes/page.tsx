"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useUser } from "@clerk/nextjs";
import toast from "react-hot-toast";
import { BookOpen, Lock, Sparkles, Loader2 } from "lucide-react";
import { cn } from "@/utils/cn";
import { usePayment } from "@/hooks/usePayment";

interface SubjectRow {
  subject: string;
  locked: boolean;
}

interface NotesListResponse {
  subjects: SubjectRow[];
  freeSubject: string | null;
  allNotesUnlocked: boolean;
  purchasedSubjects: string[];
}

export default function NotesPage() {
  const { user } = useUser();
  const [data, setData] = useState<NotesListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [claiming, setClaiming] = useState(false);
  const [pickedSubject, setPickedSubject] = useState("");

  const load = () => {
    setLoading(true);
    fetch("/api/notes")
      .then((res) => res.json())
      .then((json) => setData(json))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const { pay, loading: payLoading } = usePayment({
    onSuccess: () => {
      toast.success("Unlocked! Loading your notes...");
      setTimeout(load, 1500);
    },
    onError: (msg) => toast.error(msg),
  });

  async function claimFreeSubject() {
    if (!pickedSubject) return;
    setClaiming(true);
    try {
      const res = await fetch("/api/notes/entitlements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject: pickedSubject }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to claim");
      if (json.alreadyClaimed) toast("You already picked a free subject.");
      else toast.success(`${pickedSubject} notes unlocked for free!`);
      load();
    } catch (err: any) {
      toast.error(err.message || "Something went wrong");
    } finally {
      setClaiming(false);
    }
  }

  function buySubject(subject: string) {
    pay(
      "notes_subject",
      user?.primaryEmailAddress?.emailAddress ?? "",
      user?.fullName ?? "",
      subject
    );
  }

  function buyBundle() {
    pay("notes_bundle", user?.primaryEmailAddress?.emailAddress ?? "", user?.fullName ?? "");
  }

  if (loading || !data) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="animate-spin text-violet-600" size={28} />
      </div>
    );
  }

  const showFreePicker = !data.freeSubject && !data.allNotesUnlocked;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Notes</h1>
        <p className="text-slate-500 text-sm mt-1">
          Study notes for every subject, classes 1–12.
        </p>
      </div>

      {showFreePicker && (
        <div className="rounded-2xl border border-violet-500/20 bg-violet-600/10 p-5">
          <div className="flex items-center gap-2 text-violet-500 font-medium mb-3">
            <Sparkles size={18} />
            Pick one subject to unlock for free
          </div>
          <div className="flex flex-wrap gap-2">
            <select
              value={pickedSubject}
              onChange={(e) => setPickedSubject(e.target.value)}
              className="bg-paper-panel border border-black/10 rounded-lg px-3 py-2 text-sm text-slate-800"
            >
              <option value="">Choose a subject…</option>
              {data.subjects.map((s) => (
                <option key={s.subject} value={s.subject}>
                  {s.subject}
                </option>
              ))}
            </select>
            <button
              onClick={claimFreeSubject}
              disabled={!pickedSubject || claiming}
              className="px-4 py-2 rounded-lg bg-violet-600 text-white text-sm font-medium disabled:opacity-50"
            >
              {claiming ? "Claiming…" : "Claim for free"}
            </button>
          </div>
        </div>
      )}

      {!data.allNotesUnlocked && (
        <div className="rounded-2xl border border-amber-500/20 bg-amber-500/10 p-5 flex items-center justify-between flex-wrap gap-3">
          <div>
            <p className="text-amber-500 font-medium">Unlock every subject, every class</p>
            <p className="text-slate-500 text-sm">One-time payment, lifetime access.</p>
          </div>
          <button
            onClick={buyBundle}
            disabled={payLoading}
            className="px-4 py-2 rounded-lg bg-amber-500 text-black text-sm font-semibold disabled:opacity-50"
          >
            Unlock all — ₹999
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
        {data.subjects.map(({ subject, locked }) => (
          <div
            key={subject}
            className="rounded-2xl border border-black/5 bg-black/[0.02] p-4 flex flex-col gap-3"
          >
            <div className="flex items-center justify-between">
              <BookOpen size={20} className="text-violet-600" />
              {locked && <Lock size={16} className="text-slate-500" />}
            </div>
            <p className="text-slate-800 font-medium text-sm">{subject}</p>

            {locked ? (
              <button
                onClick={() => buySubject(subject)}
                disabled={payLoading}
                className="mt-auto px-3 py-1.5 rounded-lg bg-black/5 hover:bg-black/10 text-slate-700 text-xs font-medium disabled:opacity-50"
              >
                Unlock — ₹99
              </button>
            ) : (
              <Link
                href={`/notes/${encodeURIComponent(subject)}`}
                className={cn(
                  "mt-auto px-3 py-1.5 rounded-lg bg-violet-600/20 border border-violet-500/20 text-violet-500 text-xs font-medium text-center"
                )}
              >
                View notes
              </Link>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
