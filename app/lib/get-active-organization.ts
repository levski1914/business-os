import { db } from "./db";
import { getOrCreateDbUser } from "./get-or-create-user";

export async function getActiveOrganization() {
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

  if (!membership) {
    return null;
  }

  return membership.organization;
}
