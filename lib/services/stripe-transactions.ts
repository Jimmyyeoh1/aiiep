import "server-only";

import { connectToDatabase } from "@/lib/database/mongoose";
import Transaction from "@/lib/database/models/transaction.model";
import User from "@/lib/database/models/user.model";

export async function recordPaidCheckout(input: {
  stripeId: string;
  amount: number;
  credits: number;
  plan: string;
  buyerId: string;
  createdAt: Date;
}) {
  await connectToDatabase();

  try {
    await Transaction.create({ ...input, buyer: input.buyerId });
  } catch (error) {
    if (!(error && typeof error === "object" && "code" in error && error.code === 11000)) {
      throw error;
    }
  }

  const creditedUser = await User.findOneAndUpdate(
    { _id: input.buyerId, creditedStripeIds: { $ne: input.stripeId } },
    {
      $inc: { creditBalance: input.credits },
      $addToSet: { creditedStripeIds: input.stripeId },
    },
    { new: true }
  );

  if (!creditedUser) {
    const userExists = await User.exists({ _id: input.buyerId });
    const alreadyCredited = await User.exists({ creditedStripeIds: input.stripeId });
    if (!userExists || !alreadyCredited) throw new Error("Unable to credit checkout");
  }

  return Transaction.findOne({ stripeId: input.stripeId });
}
