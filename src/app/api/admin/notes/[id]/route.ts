import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Note } from "@/models/Note";
import { requireAdminUser } from "@/lib/admin";
import { deleteNotePdf } from "@/lib/cloudinary";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdminUser();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const { status } = await req.json();

  if (!["draft", "published"].includes(status)) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  await connectDB();
  const note = await Note.findByIdAndUpdate(id, { status }, { new: true });
  if (!note) return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json({ note });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdminUser();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;

  await connectDB();
  const note = await Note.findById(id);
  if (!note) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (note.type === "pdf" && note.cloudinaryPublicId) {
    try {
      await deleteNotePdf(note.cloudinaryPublicId, note.cloudinaryResourceType || "raw");
    } catch (error) {
      console.error("Cloudinary delete error:", error);
    }
  }

  await note.deleteOne();
  return NextResponse.json({ success: true });
}
