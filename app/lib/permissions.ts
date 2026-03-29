import { MemberRole } from "@/lib/generated/prisma/client";

export function canManageProjects(role: MemberRole) {
  return role === "OWNER" || role === "MANAGER";
}

export function canCreateUpdates(role: MemberRole) {
  return role === "OWNER" || role === "MANAGER" || role === "MEMBER";
}

export function canComment(role: MemberRole) {
  return role === "OWNER" || role === "MANAGER" || role === "MEMBER";
}

export function canUploadFiles(role: MemberRole) {
  return role === "OWNER" || role === "MANAGER" || role === "MEMBER";
}

export function canManageFinance(role: MemberRole) {
  return role === "OWNER" || role === "ACCOUNTANT";
}
