import Link from "next/link";
import { db } from "@/app/lib/db";
import { createProjectUpdate, createUpdateComment } from "./actions";
import { uploadFile } from "./upload";
import {
  canComment,
  canCreateUpdates,
  canUploadFiles,
} from "@/app/lib/permissions";
import { getOrCreateDbUser } from "@/app/lib/get-or-create-user";

type ProjectDetailsPageProps = {
  params: Promise<{
    organizationId: string;
    projectId: string;
  }>;
};

export default async function ProjectDetailsPage({
  params,
}: ProjectDetailsPageProps) {
  const { organizationId, projectId } = await params;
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
        <h1 className="text-2xl font-bold">Access denied</h1>
        <p className="mt-4 text-sm text-muted-foreground">
          You are not a member of this organization.
        </p>
      </main>
    );
  }

  const canAddUpdate = canCreateUpdates(membership.role);
  const canAddComment = canComment(membership.role);
  const canAddFiles = canUploadFiles(membership.role);

  const organization = await db.organization.findUnique({
    where: {
      id: organizationId,
    },
  });

  if (!organization) {
    return (
      <main className="mx-auto max-w-3xl p-6">
        <h1 className="text-2xl font-bold">Organization not found</h1>
      </main>
    );
  }

  const project = await db.project.findFirst({
    where: {
      id: projectId,
      organizationId,
    },
    include: {
      updates: {
        include: {
          author: true,
          comments: {
            include: {
              author: true,
            },
            orderBy: {
              createdAt: "asc",
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      },
      files: {
        orderBy: {
          createdAt: "desc",
        },
      },
    },
  });

  const activities = await db.activityLog.findMany({
    where: {
      organizationId,
    },
    include: {
      actor: true,
    },
    orderBy: {
      createdAt: "desc",
    },
    take: 20,
  });

  if (!project) {
    return (
      <main className="mx-auto max-w-3xl p-6">
        <h1 className="text-2xl font-bold">Project not found</h1>
        <p className="mt-4 text-sm text-muted-foreground">
          This project does not exist or does not belong to your organization.
        </p>

        <div className="mt-4">
          <Link
            href={`/dashboard/organizations/${organizationId}/projects`}
            className="rounded-md border px-4 py-2"
          >
            Back to projects
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{project.name}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Organization: {organization.name}
          </p>
        </div>

        <Link
          href={`/dashboard/organizations/${organizationId}/projects`}
          className="rounded-md border px-4 py-2"
        >
          Back to projects
        </Link>
      </div>

      <section className="mt-6 rounded-xl border p-4">
        <h2 className="text-lg font-semibold">Overview</h2>

        <div className="mt-4 space-y-2 text-sm">
          <div>
            <span className="font-medium">Status:</span> {project.status}
          </div>
          <div>
            <span className="font-medium">Code:</span> {project.code || "—"}
          </div>
          <div>
            <span className="font-medium">Created:</span>{" "}
            {new Date(project.createdAt).toLocaleString()}
          </div>
          <div>
            <span className="font-medium">Updated:</span>{" "}
            {new Date(project.updatedAt).toLocaleString()}
          </div>
        </div>

        <div className="mt-4">
          <h3 className="font-medium">Description</h3>
          <p className="mt-2 text-sm text-muted-foreground">
            {project.description || "No description yet."}
          </p>
        </div>
      </section>

      <section className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border p-4 md:col-span-2">
          <h2 className="text-lg font-semibold">Updates</h2>

          {canAddUpdate ? (
            <form
              action={createProjectUpdate.bind(
                null,
                organizationId,
                project.id,
              )}
              className="mt-4 space-y-4"
            >
              <div>
                <label
                  htmlFor="title"
                  className="mb-1 block text-sm font-medium"
                >
                  Title
                </label>
                <input
                  id="title"
                  name="title"
                  className="w-full rounded-md border px-3 py-2"
                  placeholder="Weekly progress update"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="progressLabel"
                  className="mb-1 block text-sm font-medium"
                >
                  Progress label
                </label>
                <input
                  id="progressLabel"
                  name="progressLabel"
                  className="w-full rounded-md border px-3 py-2"
                  placeholder="On track / Blocked / Review / Done"
                />
              </div>

              <div>
                <label
                  htmlFor="content"
                  className="mb-1 block text-sm font-medium"
                >
                  Content
                </label>
                <textarea
                  id="content"
                  name="content"
                  className="w-full rounded-md border px-3 py-2"
                  placeholder="Describe what was done, what is pending, and any blockers..."
                  rows={5}
                  required
                />
              </div>

              <button className="rounded-md border px-4 py-2">
                Add update
              </button>
            </form>
          ) : (
            <p className="text-sm text-muted-foreground">
              You do not have permission to add updates.
            </p>
          )}

          <div className="mt-6 space-y-4">
            {project.updates.length === 0 ? (
              <p className="text-sm text-muted-foreground">No updates yet.</p>
            ) : (
              project.updates.map((update) => (
                <div key={update.id} className="rounded-lg border p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="font-medium">{update.title}</h3>
                      <p className="mt-1 text-xs text-muted-foreground">
                        By {update.author.name || update.author.email}
                      </p>
                    </div>

                    {update.progressLabel ? (
                      <div className="rounded-md border px-2 py-1 text-xs">
                        {update.progressLabel}
                      </div>
                    ) : null}
                  </div>

                  <p className="mt-3 whitespace-pre-wrap text-sm">
                    {update.content}
                  </p>

                  <p className="mt-3 text-xs text-muted-foreground">
                    {new Date(update.createdAt).toLocaleString()}
                  </p>

                  <div className="mt-4 border-t pt-4">
                    <h4 className="text-sm font-medium">Comments</h4>

                    {canAddComment ? (
                      <form
                        action={createUpdateComment.bind(
                          null,
                          organizationId,
                          project.id,
                          update.id,
                        )}
                        className="mt-3 space-y-3"
                      >
                        <textarea
                          name="content"
                          className="w-full rounded-md border px-3 py-2"
                          placeholder="Write a comment..."
                          rows={3}
                          required
                        />

                        <button className="rounded-md border px-4 py-2 text-sm">
                          Add comment
                        </button>
                      </form>
                    ) : (
                      <p className="mt-3 text-sm text-muted-foreground">
                        You do not have permission to add comments.
                      </p>
                    )}

                    <div className="mt-4 space-y-3">
                      {update.comments.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                          No comments yet.
                        </p>
                      ) : (
                        update.comments.map((comment) => (
                          <div
                            key={comment.id}
                            className="rounded-md border p-3"
                          >
                            <div className="text-xs text-muted-foreground">
                              {comment.author.name || comment.author.email} •{" "}
                              {new Date(comment.createdAt).toLocaleString()}
                            </div>

                            <p className="mt-2 whitespace-pre-wrap text-sm">
                              {comment.content}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-xl border p-4 md:col-span-2">
          <h2 className="text-lg font-semibold">Files</h2>

          {canAddFiles ? (
            <form
              action={uploadFile.bind(null, organizationId, project.id)}
              className="mt-4 space-y-3"
            >
              <input
                type="file"
                name="file"
                className="block w-full text-sm"
                required
              />

              <button className="rounded-md border px-4 py-2">
                Upload file
              </button>
            </form>
          ) : (
            <p className="mt-3 text-sm text-muted-foreground">
              You do not have permission to upload files.
            </p>
          )}

          <div className="mt-4 space-y-3">
            {project.files.length === 0 ? (
              <p className="text-sm text-muted-foreground">No files yet.</p>
            ) : (
              project.files.map((file) => (
                <div key={file.id} className="rounded-md border p-3">
                  <a
                    href={file.fileUrl}
                    target="_blank"
                    className="font-medium underline"
                  >
                    {file.fileName}
                  </a>

                  <div className="text-xs text-muted-foreground">
                    {Math.round((file.size || 0) / 1024)} KB
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-xl border p-4 md:col-span-2">
          <h2 className="text-lg font-semibold">Activity</h2>

          <div className="mt-4 space-y-3">
            {activities.length === 0 ? (
              <p className="text-sm text-muted-foreground">No activity yet.</p>
            ) : (
              activities.map((activity) => (
                <div
                  key={activity.id}
                  className="rounded-md border p-3 text-sm"
                >
                  <div className="text-xs text-muted-foreground">
                    {activity.actor?.name || activity.actor?.email || "System"}{" "}
                    • {new Date(activity.createdAt).toLocaleString()}
                  </div>

                  <div className="mt-1">
                    {activity.action} {activity.entityType}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
