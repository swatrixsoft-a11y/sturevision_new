"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { Plus, FileText, Sparkles, Trash2, Eye, EyeOff, Loader2 } from "lucide-react";

interface NoteRow {
  _id: string;
  grade: string;
  subject: string;
  chapter: string;
  title: string;
  type: "pdf" | "ai_text";
  status: "draft" | "published";
}

export default function AdminNotesPage() {
  const [notes, setNotes] = useState<NoteRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    fetch("/api/admin/notes")
      .then((res) => res.json())
      .then((json) => setNotes(json.notes || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  async function toggleStatus(note: NoteRow) {
    const nextStatus = note.status === "published" ? "draft" : "published";
    const res = await fetch(`/api/admin/notes/${note._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (!res.ok) {
      toast.error("Failed to update status");
      return;
    }
    setNotes((prev) => prev.map((n) => (n._id === note._id ? { ...n, status: nextStatus } : n)));
  }

  async function remove(note: NoteRow) {
    if (!confirm(`Delete "${note.title}"? This can't be undone.`)) return;
    const res = await fetch(`/api/admin/notes/${note._id}`, { method: "DELETE" });
    if (!res.ok) {
      toast.error("Failed to delete");
      return;
    }
    setNotes((prev) => prev.filter((n) => n._id !== note._id));
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-900">Notes</h1>
        <Link
          href="/admin/notes/new"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-600 text-white text-sm font-medium"
        >
          <Plus size={16} /> New note
        </Link>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-24">
          <Loader2 className="animate-spin text-violet-600" size={28} />
        </div>
      ) : notes.length === 0 ? (
        <p className="text-slate-500 text-sm text-center py-12">No notes yet.</p>
      ) : (
        <div className="rounded-2xl border border-black/5 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-black/[0.02] text-slate-500 text-xs uppercase">
              <tr>
                <th className="text-left px-4 py-3">Title</th>
                <th className="text-left px-4 py-3">Class</th>
                <th className="text-left px-4 py-3">Subject</th>
                <th className="text-left px-4 py-3">Type</th>
                <th className="text-left px-4 py-3">Status</th>
                <th className="text-right px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {notes.map((note) => (
                <tr key={note._id} className="border-t border-black/5">
                  <td className="px-4 py-3 text-slate-800">{note.title}</td>
                  <td className="px-4 py-3 text-slate-600">{note.grade}</td>
                  <td className="px-4 py-3 text-slate-600">{note.subject}</td>
                  <td className="px-4 py-3 text-slate-600">
                    {note.type === "pdf" ? (
                      <span className="inline-flex items-center gap-1">
                        <FileText size={14} /> PDF
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1">
                        <Sparkles size={14} /> AI
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={
                        note.status === "published"
                          ? "text-emerald-600"
                          : "text-slate-500"
                      }
                    >
                      {note.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => toggleStatus(note)}
                        className="p-1.5 rounded-lg hover:bg-black/5 text-slate-600"
                        title={note.status === "published" ? "Unpublish" : "Publish"}
                      >
                        {note.status === "published" ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                      <button
                        onClick={() => remove(note)}
                        className="p-1.5 rounded-lg hover:bg-red-500/10 text-red-600"
                        title="Delete"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
