import Link from "next/link";
import { db } from "@/app/lib/db";
import { createProject } from "./actions";
import { canManageProjects } from "@/app/lib/permissions";
import { getOrCreateDbUser } from "@/app/lib/get-or-create-user";

export default async function ProjectsPage({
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
      <main className="mx-auto max-w-3xl p-6">
        <h1 className="text-2xl font-bold">Projects</h1>
        <p className="mt-4 text-sm text-muted-foreground">
          You are not a member of this organization.
        </p>
      </main>
    );
  }

  const canCreateProject = canManageProjects(membership.role);

  const organization = await db.organization.findUnique({
    where: {
      id: organizationId,
    },
  });

  if (!organization) {
    return (
      <main className="mx-auto max-w-3xl p-6">
        <h1 className="text-2xl font-bold">Projects</h1>
        <p className="mt-4 text-sm text-muted-foreground">
          Organization not found.
        </p>
      </main>
    );
  }

  const projects = await db.project.findMany({
    where: {
      organizationId,
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return (
    <main className="mx-auto max-w-3xl p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Projects</h1>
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

      {canCreateProject ? (
        <section className="mt-6 rounded-xl border p-4">
          <h2 className="text-lg font-semibold">Create project</h2>

          <form
            action={createProject.bind(null, organizationId)}
            className="mt-4 space-y-4"
          >
            <div>
              <label htmlFor="name" className="mb-1 block text-sm font-medium">
                Name
              </label>
              <input
                id="name"
                name="name"
                className="w-full rounded-md border px-3 py-2"
                placeholder="Website Redesign"
                required
              />
            </div>

            <div>
              <label htmlFor="code" className="mb-1 block text-sm font-medium">
                Code
              </label>
              <input
                id="code"
                name="code"
                className="w-full rounded-md border px-3 py-2"
                placeholder="WR-001"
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
                placeholder="Short project summary..."
                rows={4}
              />
            </div>

            <button className="rounded-md border px-4 py-2">
              Create project
            </button>
          </form>
        </section>
      ) : (
        <section className="mt-6 rounded-xl border p-4">
          <h2 className="text-lg font-semibold">Create project</h2>
          <p className="mt-3 text-sm text-muted-foreground">
            You do not have permission to create projects.
          </p>
        </section>
      )}

      <section className="mt-6 rounded-xl border p-4">
        <h2 className="text-lg font-semibold">Project list</h2>

        {projects.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">No projects yet.</p>
        ) : (
          <div className="mt-3 space-y-3">
            {projects.map((project) => (
              <div key={project.id} className="rounded-lg border p-3">
                <Link
                  href={`/dashboard/organizations/${organizationId}/projects/${project.id}`}
                  className="font-medium underline"
                >
                  {project.name}
                </Link>

                <div className="text-sm text-muted-foreground">
                  Status: {project.status}
                </div>

                {project.code ? (
                  <div className="text-sm text-muted-foreground">
                    Code: {project.code}
                  </div>
                ) : null}

                {project.description ? (
                  <div className="mt-1 text-sm">{project.description}</div>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
