import Link from "next/link";
import { currentUser } from "@clerk/nextjs/server";
import { db } from "@/app/lib/db";
import { getOrCreateDbUser } from "@/app/lib/get-or-create-user";

export default async function ProfilePage() {
  const clerkUser = await currentUser();
  const dbUser = await getOrCreateDbUser();

  const memberships = await db.organizationMember.findMany({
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

  return (
    <main className="mx-auto max-w-4xl p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Profile</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Your account information
          </p>
        </div>

        <Link href="/dashboard" className="rounded-md border px-4 py-2">
          Back to dashboard
        </Link>
      </div>

      <section className="mt-6 rounded-xl border p-4">
        <h2 className="text-lg font-semibold">Account</h2>

        <div className="mt-4 flex items-start gap-4">
          {clerkUser?.imageUrl ? (
            <img
              src={clerkUser.imageUrl}
              alt="Profile avatar"
              className="h-20 w-20 rounded-full border object-cover"
            />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-full border text-sm">
              No avatar
            </div>
          )}

          <div className="space-y-2 text-sm">
            <div>
              <span className="font-medium">Name:</span>{" "}
              {dbUser.name || "No name set"}
            </div>

            <div>
              <span className="font-medium">Email:</span> {dbUser.email}
            </div>

            <div>
              <span className="font-medium">User ID:</span> {dbUser.id}
            </div>

            <div>
              <span className="font-medium">Created:</span>{" "}
              {new Date(dbUser.createdAt).toLocaleString()}
            </div>
          </div>
        </div>
      </section>

      <section className="mt-6 rounded-xl border p-4">
        <h2 className="text-lg font-semibold">Organizations</h2>

        {memberships.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">
            You are not part of any organizations yet.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {memberships.map((membership) => (
              <div key={membership.id} className="rounded-lg border p-4">
                <div className="font-medium">
                  {membership.organization.name}
                </div>

                <div className="mt-1 text-sm text-muted-foreground">
                  Role: {membership.role}
                </div>

                {membership.organization.description ? (
                  <div className="mt-2 text-sm">
                    {membership.organization.description}
                  </div>
                ) : null}

                <div className="mt-3">
                  <Link
                    href={`/dashboard/organizations/${membership.organization.id}`}
                    className="rounded-md border px-3 py-2 text-sm"
                  >
                    Open workspace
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
