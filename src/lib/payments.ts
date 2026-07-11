import { connectDB } from "@/lib/mongodb";
import { User } from "@/models/User";
import { Payment } from "@/models/Payment";

const SUBSCRIPTION_PLAN_MAP: Record<string, { plan: string; months: number }> = {
  pro_monthly: { plan: "pro", months: 1 },
  pro_yearly: { plan: "pro", months: 12 },
  premium_monthly: { plan: "premium", months: 1 },
  premium_yearly: { plan: "premium", months: 12 },
};

interface ApplyPaymentEntitlementArgs {
  userId: string; // clerkId
  planId: string;
  subject?: string; // required for notes_subject
  orderId: string;
  paymentId: string;
  signature?: string;
  amount: number;
  currency: string;
}

// Single source of truth for what a captured payment unlocks. Used by both
// the webhook (source of truth for activation) and the client-triggered
// verify route (best-effort, same result) so the two can never diverge.
export async function applyPaymentEntitlement({
  userId,
  planId,
  subject,
  orderId,
  paymentId,
  signature,
  amount,
  currency,
}: ApplyPaymentEntitlementArgs) {
  await connectDB();

  if (planId === "notes_subject" || planId === "notes_bundle") {
    await Payment.findOneAndUpdate(
      { razorpayOrderId: orderId },
      {
        userId,
        razorpayOrderId: orderId,
        razorpayPaymentId: paymentId,
        razorpaySignature: signature,
        planId,
        plan: planId,
        amount,
        currency,
        status: "captured",
        subjectUnlocked: planId === "notes_subject" ? subject : undefined,
      },
      { upsert: true, new: true }
    );

    if (planId === "notes_subject" && subject) {
      await User.findOneAndUpdate(
        { clerkId: userId },
        { $addToSet: { "notesEntitlements.purchasedSubjects": subject } },
        { upsert: true }
      );
    } else if (planId === "notes_bundle") {
      await User.findOneAndUpdate(
        { clerkId: userId },
        {
          $set: {
            "notesEntitlements.allNotesUnlocked": true,
            "notesEntitlements.allNotesUnlockedAt": new Date(),
          },
        },
        { upsert: true }
      );
    }
    return;
  }

  const { plan, months } = SUBSCRIPTION_PLAN_MAP[planId] || { plan: "pro", months: 1 };
  const expiresAt = new Date();
  expiresAt.setMonth(expiresAt.getMonth() + months);

  await Payment.findOneAndUpdate(
    { razorpayOrderId: orderId },
    {
      userId,
      razorpayOrderId: orderId,
      razorpayPaymentId: paymentId,
      razorpaySignature: signature,
      planId,
      plan,
      amount,
      currency,
      status: "captured",
      expiresAt,
    },
    { upsert: true, new: true }
  );

  await User.findOneAndUpdate(
    { clerkId: userId },
    {
      $set: {
        "subscription.plan": plan,
        "subscription.status": "active",
        "subscription.startDate": new Date(),
        "subscription.expiresAt": expiresAt,
      },
    },
    { upsert: true }
  );
}
