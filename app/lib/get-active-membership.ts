import { db } from "./db";
import { getOrCreateDbUser } from "./get-or-create-user";

export async function getActiveMembership() {
  const dbUser = await getOrCreateDbUser();

  const membership = await db.organizationMember.findFirst({
    where: {
      userId: dbUser.id,
    },
    include: {
      organization: true,
    },
    orderBy: {
      joinedAt: "asc",
    },
  });

  return membership;
}
