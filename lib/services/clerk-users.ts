import "server-only";

import { connectToDatabase } from "@/lib/database/mongoose";
import User from "@/lib/database/models/user.model";

export async function createClerkUser(user: CreateUserParams) {
  await connectToDatabase();
  return User.findOneAndUpdate({ clerkId: user.clerkId }, user, {
    new: true,
    upsert: true,
    setDefaultsOnInsert: true,
  });
}

export async function updateClerkUser(clerkId: string, user: UpdateUserParams) {
  await connectToDatabase();
  return User.findOneAndUpdate({ clerkId }, user, { new: true });
}

export async function deleteClerkUser(clerkId: string) {
  await connectToDatabase();
  return User.findOneAndDelete({ clerkId });
}
