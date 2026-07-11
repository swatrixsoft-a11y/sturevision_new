import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Note } from "@/models/Note";
import { requireAdminUser } from "@/lib/admin";
import { uploadNotePdf } from "@/lib/cloudinary";

export async function POST(req: NextRequest) {
  const admin = await requireAdminUser();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const formData = await req.formData();
  const file = formData.get("file") as File | null;
  const grade = formData.get("grade") as string | null;
  const subject = formData.get("subject") as string | null;
  const chapter = formData.get("chapter") as string | null;
  const title = formData.get("title") as string | null;

  if (!file || !grade || !subject || !chapter || !title) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  if (file.size > 10 * 1024 * 1024) {
    return NextResponse.json({ error: "File too large. Max 10MB." }, { status: 413 });
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const uploaded = await uploadNotePdf(buffer, `${subject}-${grade}-${chapter}-${Date.now()}`);

    await connectDB();
    const note = await Note.create({
      grade,
      subject,
      chapter,
      title,
      type: "pdf",
      cloudinaryPublicId: uploaded.publicId,
      cloudinaryResourceType: uploaded.resourceType,
      status: "draft",
      createdBy: admin.emailAddresses[0]?.emailAddress || admin.id,
    });

    return NextResponse.json({ note });
  } catch (error) {
    console.error("Admin notes upload error:", error);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
