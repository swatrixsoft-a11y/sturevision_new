import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Note } from "@/models/Note";
import { requireAdminUser } from "@/lib/admin";

export async function GET(req: NextRequest) {
  const admin = await requireAdminUser();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  await connectDB();

  const grade = req.nextUrl.searchParams.get("grade");
  const subject = req.nextUrl.searchParams.get("subject");
  const status = req.nextUrl.searchParams.get("status");

  const filter: Record<string, string> = {};
  if (grade) filter.grade = grade;
  if (subject) filter.subject = subject;
  if (status) filter.status = status;

  const notes = await Note.find(filter).sort({ createdAt: -1 }).lean();
  return NextResponse.json({ notes });
}

// Saves an AI-generated note (after the admin has previewed it via
// /api/admin/notes/generate). PDF notes are created directly by
// /api/admin/notes/upload instead, since that route handles the file.
export async function POST(req: NextRequest) {
  const admin = await requireAdminUser();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { grade, subject, chapter, title, aiContent, generatedByModel } = await req.json();

  if (!grade || !subject || !chapter || !title || !aiContent) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  await connectDB();

  const note = await Note.create({
    grade,
    subject,
    chapter,
    title,
    type: "ai_text",
    aiContent,
    generatedByModel,
    status: "draft",
    createdBy: admin.emailAddresses[0]?.emailAddress || admin.id,
  });

  return NextResponse.json({ note });
}
