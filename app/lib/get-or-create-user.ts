import { currentUser } from "@clerk/nextjs/server";
import { db } from "./db";

export async function getOrCreateDbUser() {
  const clerkUser = await currentUser();

  if (!clerkUser) {
    throw new Error("Unauthorized");
  }

  const primaryEmail = clerkUser.emailAddresses[0]?.emailAddress;

  if (!primaryEmail) {
    throw new Error("User has no email");
  }

  const existingUser = await db.user.findUnique({
    where: {
      clerkUserId: clerkUser.id,
    },
  });

  if (existingUser) {
    return existingUser;
  }

  const createdUser = await db.user.create({
    data: {
      clerkUserId: clerkUser.id,
      email: primaryEmail,
      name:
        [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ") ||
        clerkUser.username ||
        null,
      avatarUrl: clerkUser.imageUrl,
    },
  });

  return createdUser;
}
