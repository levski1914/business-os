"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/app/lib/db";
import { getOrCreateDbUser } from "@/app/lib/get-or-create-user";
import { logActivity } from "@/app/lib/activity";
import { canComment, canCreateUpdates } from "@/app/lib/permissions";

export async function createProjectUpdate(
  organizationId: string,
  projectId: string,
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

  if (!canCreateUpdates(membership.role)) {
    throw new Error("You do not have permission to create updates");
  }

  const project = await db.project.findFirst({
    where: {
      id: projectId,
      organizationId,
    },
  });

  if (!project) {
    throw new Error("Project not found");
  }

  const title = String(formData.get("title") || "").trim();
  const content = String(formData.get("content") || "").trim();
  const progressLabel = String(formData.get("progressLabel") || "").trim();

  if (!title) {
    throw new Error("Update title is required");
  }

  if (!content) {
    throw new Error("Update content is required");
  }

  const update = await db.projectUpdate.create({
    data: {
      projectId: project.id,
      authorId: dbUser.id,
      title,
      content,
      progressLabel: progressLabel || null,
    },
  });

  await logActivity({
    organizationId,
    actorId: dbUser.id,
    entityType: "update",
    entityId: update.id,
    action: "created",
  });

  revalidatePath(
    `/dashboard/organizations/${organizationId}/projects/${projectId}`,
  );
}

export async function createUpdateComment(
  organizationId: string,
  projectId: string,
  updateId: string,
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

  if (!canComment(membership.role)) {
    throw new Error("You do not have permission to comment");
  }

  const project = await db.project.findFirst({
    where: {
      id: projectId,
      organizationId,
    },
  });

  if (!project) {
    throw new Error("Project not found");
  }

  const update = await db.projectUpdate.findFirst({
    where: {
      id: updateId,
      projectId: project.id,
    },
  });

  if (!update) {
    throw new Error("Update not found");
  }

  const content = String(formData.get("content") || "").trim();

  if (!content) {
    throw new Error("Comment content is required");
  }

  const comment = await db.comment.create({
    data: {
      projectId: project.id,
      updateId: update.id,
      authorId: dbUser.id,
      content,
    },
  });

  await logActivity({
    organizationId,
    actorId: dbUser.id,
    entityType: "comment",
    entityId: comment.id,
    action: "created",
  });

  revalidatePath(
    `/dashboard/organizations/${organizationId}/projects/${projectId}`,
  );
}
