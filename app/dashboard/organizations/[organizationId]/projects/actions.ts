"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/app/lib/db";
import { canManageProjects } from "@/app/lib/permissions";
import { getOrCreateDbUser } from "@/app/lib/get-or-create-user";
import { logActivity } from "@/app/lib/activity";

export async function createProject(
  organizationId: string,
  formData: FormData,
) {
  const dbUser = await getOrCreateDbUser();

  const membership = await db.organizationMember.findFirst({
    where: {
      organizationId,
      userId: dbUser.id,
    },
  });

  if (!membership) {
    throw new Error("You are not a member of this organization");
  }

  if (!canManageProjects(membership.role)) {
    throw new Error("You do not have permission to create projects");
  }

  const name = String(formData.get("name") || "").trim();
  const code = String(formData.get("code") || "").trim();
  const description = String(formData.get("description") || "").trim();

  if (!name) {
    throw new Error("Project name is required");
  }

  const project = await db.project.create({
    data: {
      organizationId,
      name,
      code: code || null,
      description: description || null,
    },
  });

  await logActivity({
    organizationId,
    actorId: dbUser.id,
    entityType: "project",
    entityId: project.id,
    action: "created",
  });

  revalidatePath(`/dashboard/organizations/${organizationId}/projects`);
}
