import { auth } from "@clerk/nextjs/server";
import { db } from "../lib/db";
import { getOrCreateDbUser } from "../lib/get-or-create-user";
import { createOrganization } from "./actions";
import Link from "next/link";
export default async function DashboardPage() {
  const { userId } = await auth();

  if (!userId) {
    return null;
  }

  const dbUser = await getOrCreateDbUser();

  const memberships = await db.organizationMember.findMany({
    where: {
      userId: dbUser.id,
    },
    include: {
      organization: true,
    },
    orderBy: {
      joinedAt: "desc",
    },
  });

  return (
    <main className="mx-auto max-w-3xl p-6">
      <h1 className="text-2xl font-bold">Dashboard</h1>
      <div className="mt-4">
        <Link
          href="/dashboard/projects"
          className="rounded-md border px-4 py-2"
        >
          Open projects
        </Link>
        <Link href="/dashboard/profile" className="rounded-md border px-4 py-2">
          Open profile
        </Link>
      </div>
      <section className="mt-6 rounded-xl border p-4">
        <h2 className="text-lg font-semibold">Create organization</h2>

        <form action={createOrganization} className="mt-4 space-y-4">
          <div>
            <label htmlFor="name" className="mb-1 block text-sm font-medium">
              Name
            </label>
            <input
              id="name"
              name="name"
              className="w-full rounded-md border px-3 py-2"
              placeholder="Acme Studio"
              required
            />
          </div>

          <div>
            <label
              htmlFor="description"
              className="mb-1 block text-sm font-medium"
            >
              Description
            </label>
            <textarea
              id="description"
              name="description"
              className="w-full rounded-md border px-3 py-2"
              placeholder="What this company does..."
              rows={4}
            />
          </div>

          <button className="rounded-md border px-4 py-2">
            Create organization
          </button>
        </form>
      </section>

      <section className="mt-6 rounded-xl border p-4">
        <h2 className="text-lg font-semibold">Your organizations</h2>

        {memberships.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">
            No organizations yet.
          </p>
        ) : (
          <div className="mt-3 space-y-3">
            {memberships.map((membership) => (
              <div key={membership.id} className="rounded-lg border p-3">
                <div className="font-medium">
                  {membership.organization.name}
                </div>

                <div className="text-sm text-muted-foreground">
                  Role: {membership.role}
                </div>

                <div className="mt-3 flex gap-2">
                  <Link
                    href={`/dashboard/organizations/${membership.organization.id}`}
                    className="rounded border px-3 py-1 text-sm"
                  >
                    Open workspace
                  </Link>

                  <Link
                    href={`/dashboard/organizations/${membership.organization.id}/projects`}
                    className="rounded border px-3 py-1 text-sm"
                  >
                    Projects
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
