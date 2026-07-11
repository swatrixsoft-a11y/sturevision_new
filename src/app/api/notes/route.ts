import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { User } from "@/models/User";
import { Note } from "@/models/Note";
import { hasNotesAccess } from "@/lib/notesAccess";
import { getAllNotesSubjects, getGradesForNotesSubject } from "@/types";

export async function GET(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    await connectDB();
    const dbUser = await User.findOne({ clerkId: userId }).select("notesEntitlements").lean();
    const entitlements = (dbUser as any)?.notesEntitlements || {
      freeSubject: null,
      purchasedSubjects: [],
      allNotesUnlocked: false,
    };

    const subjectParam = req.nextUrl.searchParams.get("subject");

    if (subjectParam) {
      const locked = !hasNotesAccess(entitlements, subjectParam);
      const grades = getGradesForNotesSubject(subjectParam);

      if (locked) {
        return NextResponse.json({ subject: subjectParam, locked: true, grades, chaptersByGrade: {} });
      }

      const notes = await Note.find({ subject: subjectParam, status: "published" })
        .select("_id grade chapter title type chapterOrder")
        .sort({ grade: 1, chapterOrder: 1, chapter: 1 })
        .lean();

      const chaptersByGrade: Record<string, any[]> = {};
      for (const grade of grades) chaptersByGrade[grade] = [];
      for (const n of notes as any[]) {
        if (!chaptersByGrade[n.grade]) chaptersByGrade[n.grade] = [];
        chaptersByGrade[n.grade].push({
          id: n._id,
          chapter: n.chapter,
          title: n.title,
          type: n.type,
        });
      }

      return NextResponse.json({ subject: subjectParam, locked: false, grades, chaptersByGrade });
    }

    const subjects = getAllNotesSubjects().map((subject) => ({
      subject,
      locked: !hasNotesAccess(entitlements, subject),
    }));

    return NextResponse.json({
      subjects,
      freeSubject: entitlements.freeSubject,
      allNotesUnlocked: entitlements.allNotesUnlocked,
      purchasedSubjects: entitlements.purchasedSubjects,
    });
  } catch (error) {
    console.error("Notes list error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
