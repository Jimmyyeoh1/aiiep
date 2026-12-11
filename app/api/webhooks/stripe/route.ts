import { plans } from "@/constants";
import { recordPaidCheckout } from "@/lib/services/stripe-transactions";
import { NextResponse } from "next/server";
import Stripe from "stripe";

export async function POST(request: Request) {
  const body = await request.text();

  const sig = request.headers.get("stripe-signature");
  const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;
  const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
  if (!sig || !endpointSecret || !stripeSecretKey) {
    return NextResponse.json({ message: "Webhook is not configured" }, { status: 400 });
  }

  let event;

  try {
    event = new Stripe(stripeSecretKey).webhooks.constructEvent(body, sig, endpointSecret);
  } catch {
    return NextResponse.json({ message: "Webhook signature verification failed" }, { status: 400 });
  }

  // Get the ID and type
  const eventType = event.type;

  // CREATE
  if (eventType === "checkout.session.completed") {
    const { id, amount_total, metadata, payment_status } = event.data.object;

    if (payment_status !== "paid") return NextResponse.json({ message: "Payment not complete" });
    const plan = plans.find((item) => item.name === metadata?.plan && item.price > 0);
    const buyerId = metadata?.buyerId;
    if (!plan || !buyerId || amount_total !== plan.price * 100 || Number(metadata?.credits) !== plan.credits) {
      return NextResponse.json({ message: "Invalid checkout metadata" }, { status: 400 });
    }

    const transaction = {
      stripeId: id,
      amount: amount_total / 100,
      plan: plan.name,
      credits: plan.credits,
      buyerId,
      createdAt: new Date(),
    };

    const newTransaction = await recordPaidCheckout(transaction);
    
    return NextResponse.json({ message: "OK", transaction: newTransaction });
  }

  return new Response("", { status: 200 });
}
