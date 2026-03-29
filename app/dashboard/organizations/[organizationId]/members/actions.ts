"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/app/lib/db";
import { getOrCreateDbUser } from "@/app/lib/get-or-create-user";
import { logActivity } from "@/app/lib/activity";
import { canManageProjects } from "@/app/lib/permissions";
import { MemberRole } from "@/lib/generated/prisma/enums";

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

export async function addMember(organizationId: string, formData: FormData) {
  const dbUser = await getOrCreateDbUser();

  await requireOrganizationManager(organizationId, dbUser.id);

  const email = String(formData.get("email") || "")
    .trim()
    .toLowerCase();

  const role = String(formData.get("role") || "").trim() as MemberRole;

  if (!email) {
    throw new Error("Email is required");
  }

  if (!["OWNER", "MANAGER", "MEMBER", "ACCOUNTANT"].includes(role)) {
    throw new Error("Invalid role");
  }

  const targetUser = await db.user.findUnique({
    where: {
      email,
    },
  });

  if (!targetUser) {
    throw new Error("User not found. This user must register first.");
  }

  const existingMembership = await db.organizationMember.findFirst({
    where: {
      organizationId,
      userId: targetUser.id,
    },
  });

  if (existingMembership) {
    throw new Error("User is already a member of this organization");
  }

  const newMembership = await db.organizationMember.create({
    data: {
      organizationId,
      userId: targetUser.id,
      role,
    },
  });

  await logActivity({
    organizationId,
    actorId: dbUser.id,
    entityType: "organization_member",
    entityId: newMembership.id,
    action: "created",
    metadata: {
      targetUserId: targetUser.id,
      targetEmail: targetUser.email,
      role,
    },
  });

  revalidatePath(`/dashboard/organizations/${organizationId}/members`);
}

export async function updateMemberRole(
  organizationId: string,
  membershipId: string,
  formData: FormData,
) {
  const dbUser = await getOrCreateDbUser();

  const actingMembership = await requireOrganizationManager(
    organizationId,
    dbUser.id,
  );

  const role = String(formData.get("role") || "").trim() as MemberRole;

  if (!["OWNER", "MANAGER", "MEMBER", "ACCOUNTANT"].includes(role)) {
    throw new Error("Invalid role");
  }

  const targetMembership = await db.organizationMember.findFirst({
    where: {
      id: membershipId,
      organizationId,
    },
  });

  if (!targetMembership) {
    throw new Error("Membership not found");
  }

  await db.organizationMember.update({
    where: {
      id: membershipId,
    },
    data: {
      role,
    },
  });

  await logActivity({
    organizationId,
    actorId: dbUser.id,
    entityType: "organization_member",
    entityId: membershipId,
    action: "updated_role",
    metadata: {
      oldRole: targetMembership.role,
      newRole: role,
      actorRole: actingMembership.role,
    },
  });

  revalidatePath(`/dashboard/organizations/${organizationId}/members`);
}

export async function removeMember(
  organizationId: string,
  membershipId: string,
) {
  const dbUser = await getOrCreateDbUser();

  await requireOrganizationManager(organizationId, dbUser.id);

  const targetMembership = await db.organizationMember.findFirst({
    where: {
      id: membershipId,
      organizationId,
    },
    include: {
      user: true,
    },
  });

  if (!targetMembership) {
    throw new Error("Membership not found");
  }

  await db.organizationMember.delete({
    where: {
      id: membershipId,
    },
  });

  await logActivity({
    organizationId,
    actorId: dbUser.id,
    entityType: "organization_member",
    entityId: membershipId,
    action: "removed",
    metadata: {
      targetUserId: targetMembership.userId,
      targetEmail: targetMembership.user.email,
      removedRole: targetMembership.role,
    },
  });

  revalidatePath(`/dashboard/organizations/${organizationId}/members`);
}
