import { db } from "./db";

type LogActivityParams = {
  organizationId: string;
  actorId?: string;
  entityType: string;
  entityId: string;
  action: string;
  metadata?: Record<string, any>;
};

export async function logActivity(params: LogActivityParams) {
  await db.activityLog.create({
    data: {
      organizationId: params.organizationId,
      actorId: params.actorId,
      entityType: params.entityType,
      entityId: params.entityId,
      action: params.action,
      metadataJson: params.metadata || {},
    },
  });
}
