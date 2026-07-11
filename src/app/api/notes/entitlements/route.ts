import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { User } from "@/models/User";
import { getAllNotesSubjects } from "@/types";

// Claims the one-time free subject. Atomic on the "freeSubject is still
// null" condition so concurrent requests can't both succeed.
export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { subject } = await req.json();
    if (!subject || !getAllNotesSubjects().includes(subject)) {
      return NextResponse.json({ error: "Invalid subject" }, { status: 400 });
    }

    await connectDB();

    // No upsert here: the User doc is created on first dashboard load, and
    // upserting on this partial filter (clerkId + freeSubject:null) would
    // violate the unique clerkId index once a doc with a non-null
    // freeSubject already exists.
    const claimed = await User.findOneAndUpdate(
      { clerkId: userId, "notesEntitlements.freeSubject": null },
      {
        $set: {
          "notesEntitlements.freeSubject": subject,
          "notesEntitlements.freeSubjectChosenAt": new Date(),
        },
      },
      { new: true }
    ).select("notesEntitlements");

    if (claimed) {
      return NextResponse.json({ freeSubject: subject, alreadyClaimed: false });
    }

    // No doc matched the null-freeSubject condition — either it was
    // already claimed, or the user doc doesn't exist yet.
    const existing = await User.findOne({ clerkId: userId }).select("notesEntitlements");
    if (!existing) return NextResponse.json({ error: "User not found" }, { status: 404 });

    return NextResponse.json({
      freeSubject: existing.notesEntitlements?.freeSubject ?? null,
      alreadyClaimed: true,
    });
  } catch (error) {
    console.error("Free subject claim error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
