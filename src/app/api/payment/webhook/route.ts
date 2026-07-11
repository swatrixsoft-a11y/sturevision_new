import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { applyPaymentEntitlement } from "@/lib/payments";

export async function POST(req: NextRequest) {
  try {
    const body = await req.text();
    const signature = req.headers.get("x-razorpay-signature") || "";

    const expectedSig = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET!)
      .update(body)
      .digest("hex");

    if (expectedSig !== signature) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
    }

    const event = JSON.parse(body);

    if (event.event === "payment.captured") {
      const entity = event.payload.payment.entity;
      const { notes, id: paymentId, order_id: orderId, amount, currency } = entity;
      const { userId, planId, subject } = notes || {};

      if (userId && planId) {
        await applyPaymentEntitlement({
          userId,
          planId,
          subject: subject || undefined,
          orderId,
          paymentId,
          amount,
          currency,
        });
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Webhook error:", error);
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}
