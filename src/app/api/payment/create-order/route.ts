import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { User } from "@/models/User";
import { hasNotesAccess } from "@/lib/notesAccess";
import { getAllNotesSubjects } from "@/types";

const PLANS = {
  pro_monthly: { amount: 19900, currency: "INR", description: "Student Pro – Monthly" },
  pro_yearly: { amount: 99900, currency: "INR", description: "Student Pro – Yearly" },
  premium_monthly: { amount: 49900, currency: "INR", description: "Premium AI – Monthly" },
  premium_yearly: { amount: 299900, currency: "INR", description: "Premium AI – Yearly" },
  notes_subject: { amount: 9900, currency: "INR", description: "Notes – Single Subject" },
  notes_bundle: { amount: 99900, currency: "INR", description: "Notes – All Subjects Bundle" },
} as const;

type PlanId = keyof typeof PLANS;

export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { planId, subject } = (await req.json()) as { planId: PlanId; subject?: string };

    if (!PLANS[planId]) {
      return NextResponse.json({ error: "Invalid plan" }, { status: 400 });
    }

    let description: string = PLANS[planId].description;

    if (planId === "notes_subject") {
      if (!subject || !getAllNotesSubjects().includes(subject)) {
        return NextResponse.json({ error: "Invalid subject" }, { status: 400 });
      }

      await connectDB();
      const dbUser = await User.findOne({ clerkId: userId }).select("notesEntitlements").lean();
      if (hasNotesAccess((dbUser as any)?.notesEntitlements, subject)) {
        return NextResponse.json({ error: "You already have access to this subject" }, { status: 400 });
      }
      description = `Notes – ${subject}`;
    }

    if (planId === "notes_bundle") {
      await connectDB();
      const dbUser = await User.findOne({ clerkId: userId }).select("notesEntitlements").lean();
      if ((dbUser as any)?.notesEntitlements?.allNotesUnlocked) {
        return NextResponse.json({ error: "You already have access to all notes" }, { status: 400 });
      }
    }

    const plan = PLANS[planId];

    // Dynamically import Razorpay to avoid build issues when key is missing
    const Razorpay = (await import("razorpay")).default;
    const razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID!,
      key_secret: process.env.RAZORPAY_KEY_SECRET!,
    });

    const order = await razorpay.orders.create({
      amount: plan.amount,
      currency: plan.currency,
      notes: { userId, planId, subject: planId === "notes_subject" ? subject! : "" },
    });

    return NextResponse.json({
      orderId: order.id,
      amount: plan.amount,
      currency: plan.currency,
      description,
      keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
    });
  } catch (error) {
    console.error("Payment order error:", error);
    return NextResponse.json({ error: "Payment initialization failed" }, { status: 500 });
  }
}
