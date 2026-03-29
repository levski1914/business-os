"use server";

import { revalidatePath } from "next/cache";
import { db } from "../lib/db";
import { getOrCreateDbUser } from "../lib/get-or-create-user";
import { slugify } from "../lib/slugify";
import { logActivity } from "@/app/lib/activity";
import { clerkClient } from "@clerk/nextjs/server";

export async function createOrganization(formData: FormData) {
  const dbUser = await getOrCreateDbUser();

  const name = String(formData.get("name") || "").trim();
  const description = String(formData.get("description") || "").trim();

  if (!name) {
    throw new Error("Organization name is required");
  }

  const baseSlug = slugify(name);
  const slug = `${baseSlug}-${Math.floor(Math.random() * 10000)}`;

  const client = await clerkClient();

  const clerkOrg = await client.organizations.createOrganization({
    name,
    slug,
    createdBy: dbUser.clerkUserId,
  });

  const organization = await db.organization.create({
    data: {
      name,
      slug,
      description: description || null,
      clerkOrganizationId: clerkOrg.id,
      members: {
        create: {
          userId: dbUser.id,
          role: "OWNER",
        },
      },
    },
  });

  await logActivity({
    organizationId: organization.id,
    actorId: dbUser.id,
    entityType: "organization",
    entityId: organization.id,
    action: "created",
  });

  revalidatePath("/dashboard");
}
