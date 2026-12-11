"use server";

import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import Stripe from "stripe";
import { plans } from "@/constants";
import User from "../database/models/user.model";
import { connectToDatabase } from "../database/mongoose";

export async function checkoutCredits(transaction: CheckoutTransactionParams){
    const { userId: clerkId } = await auth();
    if (!clerkId) throw new Error("Unauthorized");
    const plan = plans.find((item) => item.name === transaction.plan && item.price > 0);
    if (!plan) throw new Error("Invalid credit package");
    if (!process.env.STRIPE_SECRET_KEY || !process.env.NEXT_PUBLIC_SERVER_URL) {
      throw new Error("Stripe checkout is not configured");
    }
    await connectToDatabase();
    const buyer = await User.findOne({ clerkId });
    if (!buyer) throw new Error("User not found");

    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

    const amount = Number(plan.price) * 100;

    const session = await stripe.checkout.sessions.create({
        line_items: [
          {
            price_data: {
              currency: 'myr',
              unit_amount: amount,
              product_data: {
                name: plan.name,
              }
            },
            quantity: 1
          }
        ],
        metadata: {
          plan: plan.name,
          credits: String(plan.credits),
          buyerId: buyer._id.toString(),
        },
        mode: 'payment',
        success_url: `${process.env.NEXT_PUBLIC_SERVER_URL}/profile`,
        cancel_url: `${process.env.NEXT_PUBLIC_SERVER_URL}/`,
      })

  
      redirect(session.url!)
}
