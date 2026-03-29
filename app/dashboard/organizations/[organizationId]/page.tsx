import Link from "next/link";
import { db } from "@/app/lib/db";

export default async function OrganizationPage({
  params,
}: {
  params: Promise<{ organizationId: string }>;
}) {
  const { organizationId } = await params;

  const organization = await db.organization.findUnique({
    where: { id: organizationId },
  });

  if (!organization) {
    return (
      <main className="mx-auto max-w-3xl p-6">
        <h1 className="text-2xl font-bold">Organization not found</h1>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl p-6">
      <h1 className="text-2xl font-bold">{organization.name}</h1>

      <div className="mt-6 flex gap-3">
        <Link
          href={`/dashboard/organizations/${organization.id}/projects`}
          className="rounded border px-4 py-2"
        >
          Projects
        </Link>

        <Link
          href={`/dashboard/organizations/${organization.id}/members`}
          className="rounded border px-4 py-2"
        >
          Members
        </Link>
      </div>
    </main>
  );
}
