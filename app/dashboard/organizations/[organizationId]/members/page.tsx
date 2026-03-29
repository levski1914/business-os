import Link from "next/link";
import { db } from "@/app/lib/db";
import { getOrCreateDbUser } from "@/app/lib/get-or-create-user";
import { addMember, removeMember, updateMemberRole } from "./actions";
import { inviteMember } from "./invitations";
export default async function MembersPage({
  params,
}: {
  params: Promise<{ organizationId: string }>;
}) {
  const { organizationId } = await params;
  const dbUser = await getOrCreateDbUser();

  const membership = await db.organizationMember.findFirst({
    where: {
      organizationId,
      userId: dbUser.id,
    },
  });

  if (!membership) {
    return (
      <main className="mx-auto max-w-4xl p-6">
        <h1 className="text-2xl font-bold">Access denied</h1>
        <p className="mt-4 text-sm text-muted-foreground">
          You are not a member of this organization.
        </p>
      </main>
    );
  }

  const canManageMembers =
    membership.role === "OWNER" || membership.role === "MANAGER";

  const organization = await db.organization.findUnique({
    where: {
      id: organizationId,
    },
  });

  if (!organization) {
    return (
      <main className="mx-auto max-w-4xl p-6">
        <h1 className="text-2xl font-bold">Organization not found</h1>
      </main>
    );
  }

  const members = await db.organizationMember.findMany({
    where: {
      organizationId,
    },
    include: {
      user: true,
    },
    orderBy: {
      joinedAt: "asc",
    },
  });

  return (
    <main className="mx-auto max-w-4xl p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Members</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Organization: {organization.name}
          </p>
        </div>

        <Link
          href={`/dashboard/organizations/${organizationId}`}
          className="rounded-md border px-4 py-2"
        >
          Back to workspace
        </Link>
      </div>

      {/* {canManageMembers ? (
        <section className="mt-6 rounded-xl border p-4">
          <h2 className="text-lg font-semibold">Add member</h2>

          <form
            action={addMember.bind(null, organizationId)}
            className="mt-4 grid gap-4 md:grid-cols-3"
          >
            <input
              name="email"
              type="email"
              placeholder="user@example.com"
              className="rounded-md border px-3 py-2 md:col-span-2"
              required
            />

            <select
              name="role"
              className="rounded-md border px-3 py-2"
              defaultValue="MEMBER"
            >
              <option value="OWNER">OWNER</option>
              <option value="MANAGER">MANAGER</option>
              <option value="MEMBER">MEMBER</option>
              <option value="ACCOUNTANT">ACCOUNTANT</option>
            </select>

            <button className="rounded-md border px-4 py-2 md:col-span-3">
              Add member
            </button>
          </form>
        </section>
        
      ) : (
        <section className="mt-6 rounded-xl border p-4">
          <h2 className="text-lg font-semibold">Add member</h2>
          <p className="mt-3 text-sm text-muted-foreground">
            You do not have permission to manage members.
          </p>
        </section>
      )} */}
      <section className="mt-6 rounded-xl border p-4">
        <h2 className="text-lg font-semibold">Invite member</h2>

        {canManageMembers ? (
          <form
            action={inviteMember.bind(null, organizationId)}
            className="mt-4 grid gap-4 md:grid-cols-3"
          >
            <input
              name="email"
              type="email"
              placeholder="user@example.com"
              className="rounded-md border px-3 py-2 md:col-span-2"
              required
            />

            <select
              name="role"
              className="rounded-md border px-3 py-2"
              defaultValue="MEMBER"
            >
              <option value="OWNER">OWNER</option>
              <option value="MANAGER">MANAGER</option>
              <option value="MEMBER">MEMBER</option>
              <option value="ACCOUNTANT">ACCOUNTANT</option>
            </select>

            <button className="rounded-md border px-4 py-2 md:col-span-3">
              Send invitation
            </button>
          </form>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">
            You do not have permission to invite members.
          </p>
        )}
      </section>
      <section className="mt-6 rounded-xl border p-4">
        <h2 className="text-lg font-semibold">Member list</h2>

        <div className="mt-4 space-y-4">
          {members.map((member) => (
            <div key={member.id} className="rounded-lg border p-4">
              <div className="font-medium">
                {member.user.name || member.user.email}
              </div>

              <div className="text-sm text-muted-foreground">
                {member.user.email}
              </div>

              <div className="mt-1 text-sm">Current role: {member.role}</div>

              <div className="mt-1 text-xs text-muted-foreground">
                Joined: {new Date(member.joinedAt).toLocaleString()}
              </div>

              {canManageMembers ? (
                <div className="mt-4 flex flex-col gap-3 md:flex-row md:items-center">
                  <form
                    action={updateMemberRole.bind(
                      null,
                      organizationId,
                      member.id,
                    )}
                    className="flex gap-2"
                  >
                    <select
                      name="role"
                      defaultValue={member.role}
                      className="rounded-md border px-3 py-2"
                    >
                      <option value="OWNER">OWNER</option>
                      <option value="MANAGER">MANAGER</option>
                      <option value="MEMBER">MEMBER</option>
                      <option value="ACCOUNTANT">ACCOUNTANT</option>
                    </select>

                    <button className="rounded-md border px-4 py-2">
                      Update role
                    </button>
                  </form>

                  <form
                    action={removeMember.bind(null, organizationId, member.id)}
                  >
                    <button className="rounded-md border px-4 py-2">
                      Remove
                    </button>
                  </form>
                </div>
              ) : null}
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
