import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { User } from "@/models/User";
import { Note } from "@/models/Note";
import { hasNotesAccess } from "@/lib/notesAccess";
import { getSignedDownloadUrl } from "@/lib/cloudinary";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;

    await connectDB();
    const note = await Note.findOne({ _id: id, status: "published" }).lean();
    if (!note) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const dbUser = await User.findOne({ clerkId: userId }).select("notesEntitlements").lean();
    const entitlements = (dbUser as any)?.notesEntitlements;

    if (!hasNotesAccess(entitlements, (note as any).subject)) {
      return NextResponse.json({ error: "This subject is locked" }, { status: 403 });
    }

    const n = note as any;

    if (n.type === "ai_text") {
      await Note.updateOne({ _id: id }, { $inc: { viewCount: 1 } });
      return NextResponse.json({
        type: "ai_text",
        title: n.title,
        chapter: n.chapter,
        aiContent: n.aiContent,
      });
    }

    // pdf — mint a fresh, short-lived signed URL rather than exposing a
    // permanent Cloudinary URL (see notes/route.ts for why)
    const downloadUrl = getSignedDownloadUrl(n.cloudinaryPublicId);
    await Note.updateOne({ _id: id }, { $inc: { downloadCount: 1 } });

    return NextResponse.json({
      type: "pdf",
      title: n.title,
      chapter: n.chapter,
      downloadUrl,
    });
  } catch (error) {
    console.error("Note fetch error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
