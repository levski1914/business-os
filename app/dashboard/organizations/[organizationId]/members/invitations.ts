"use server";

import { revalidatePath } from "next/cache";
import { clerkClient } from "@clerk/nextjs/server";
import { db } from "@/app/lib/db";
import { getOrCreateDbUser } from "@/app/lib/get-or-create-user";

async function requireOrganizationManager(
  organizationId: string,
  userId: string,
) {
  const membership = await db.organizationMember.findFirst({
    where: {
      organizationId,
      userId,
    },
  });

  if (!membership) {
    throw new Error("You are not a member of this organization");
  }

  const canManageMembers =
    membership.role === "OWNER" || membership.role === "MANAGER";

  if (!canManageMembers) {
    throw new Error("You do not have permission to manage members");
  }

  return membership;
}

function mapRoleToClerkRole(role: string) {
  // MVP mapping
  // after this you can align your internal roles with Clerk org roles more precisely
  switch (role) {
    case "OWNER":
      return "org:admin";
    case "MANAGER":
      return "org:admin";
    case "ACCOUNTANT":
      return "org:member";
    case "MEMBER":
    default:
      return "org:member";
  }
}

export async function inviteMember(organizationId: string, formData: FormData) {
  const dbUser = await getOrCreateDbUser();

  const organization = await db.organization.findUnique({
    where: {
      id: organizationId,
    },
  });

  if (!organization?.clerkOrganizationId) {
    throw new Error("This organization is not linked to Clerk yet");
  }
  await requireOrganizationManager(organizationId, dbUser.id);

  const email = String(formData.get("email") || "")
    .trim()
    .toLowerCase();

  const role = String(formData.get("role") || "").trim();

  if (!email) {
    throw new Error("Email is required");
  }

  if (!["OWNER", "MANAGER", "MEMBER", "ACCOUNTANT"].includes(role)) {
    throw new Error("Invalid role");
  }

  const client = await clerkClient();

  await client.organizations.createOrganizationInvitation({
    organizationId: organization.clerkOrganizationId,
    inviterUserId: dbUser.clerkUserId,
    emailAddress: email,
    role: mapRoleToClerkRole(role),
    publicMetadata: {
      internalRole: role,
      localOrganizationId: organizationId,
    },
    redirectUrl: `${process.env.NEXT_PUBLIC_APP_URL}/accept-invitation`,
  });

  revalidatePath(`/dashboard/organizations/${organizationId}/members`);
}
