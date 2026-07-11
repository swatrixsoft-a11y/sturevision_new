import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/admin";
import { generateNotesContent } from "@/lib/openai";

// Preview-only — does not write to the DB. The admin reviews the output
// and calls POST /api/admin/notes to actually save it.
export async function POST(req: NextRequest) {
  const admin = await requireAdminUser();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { grade, subject, chapter, board } = await req.json();

  if (!grade || !subject || !chapter) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  const content = await generateNotesContent(grade, subject, chapter, board || "CBSE");

  if (!content?.trim()) {
    return NextResponse.json({ error: "Generation failed, try again" }, { status: 500 });
  }

  return NextResponse.json({ content, generatedByModel: "llama-3.1-8b-instant" });
}
