"use server";

import { db } from "@/app/lib/db";
import { supabase } from "@/app/lib/supabase";
import { getOrCreateDbUser } from "@/app/lib/get-or-create-user";
import { revalidatePath } from "next/cache";
import { canUploadFiles } from "@/app/lib/permissions";

export async function uploadFile(
  organizationId: string,
  projectId: string,
  formData: FormData,
) {
  const file = formData.get("file") as File;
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

  if (!canUploadFiles(membership.role)) {
    throw new Error("You do not have permission to upload files");
  }

  if (!file) {
    throw new Error("No file uploaded");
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

  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);

  const filePath = `${organizationId}/${projectId}/${Date.now()}-${file.name}`;

  const { error } = await supabase.storage
    .from("files")
    .upload(filePath, buffer, {
      contentType: file.type,
    });

  if (error) {
    throw new Error(error.message);
  }

  const { data } = supabase.storage.from("files").getPublicUrl(filePath);

  await db.fileAsset.create({
    data: {
      organizationId,
      projectId,
      uploadedById: dbUser.id,
      fileName: file.name,
      fileUrl: data.publicUrl,
      mimeType: file.type,
      size: file.size,
    },
  });

  revalidatePath(
    `/dashboard/organizations/${organizationId}/projects/${projectId}`,
  );
}
