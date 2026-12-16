export type UserRole = "USER" | "ADMIN" | "SUPER_ADMIN";

export type PermissionKey =
  | "stats:read"
  | "registrations:read"
  | "registrations:edit"
  | "registrations:review"
  | "registrations:bulk_review"
  | "registrations:lock"
  | "registrations:notes"
  | "registrations:soft_delete"
  | "registrations:export"
  | "users:read"
  | "users:edit"
  | "users:disable"
  | "users:reset_password"
  | "users:force_logout"
  | "users:soft_delete"
  | "users:hard_delete"
  | "admins:read"
  | "admins:manage"
  | "settings:read"
  | "settings:write"
  | "backup:read_export"
  | "data:cleanup"
  | "audit:read"
  | "invitations:read"
  | "invitations:send";

const ADMIN_PERMISSIONS: readonly PermissionKey[] = [
  "stats:read",
  "registrations:read",
  "registrations:edit",
  "registrations:review",
  "registrations:bulk_review",
  "registrations:lock",
  "registrations:notes",
  "registrations:soft_delete",
  "registrations:export",
  "users:read",
  "users:edit",
  "users:disable",
  "users:reset_password",
  "users:force_logout",
  "users:soft_delete",
  "settings:read",
  "audit:read",
  "invitations:read",
  "invitations:send",
];

const SUPER_ADMIN_PERMISSIONS: readonly PermissionKey[] = [
  ...ADMIN_PERMISSIONS,
  "users:hard_delete",
  "admins:read",
  "admins:manage",
  "settings:write",
  "backup:read_export",
  "data:cleanup",
];

export const ROLE_PERMISSIONS: Record<UserRole, ReadonlySet<PermissionKey>> = {
  USER: new Set<PermissionKey>(),
  ADMIN: new Set<PermissionKey>(ADMIN_PERMISSIONS),
  SUPER_ADMIN: new Set<PermissionKey>(SUPER_ADMIN_PERMISSIONS),
};

export const SENSITIVE_PERMISSIONS: ReadonlySet<PermissionKey> = new Set<PermissionKey>([
  "registrations:bulk_review",
  "registrations:soft_delete",
  "users:disable",
  "users:reset_password",
  "users:force_logout",
  "users:soft_delete",
  "users:hard_delete",
  "admins:manage",
  "backup:read_export",
  "data:cleanup",
  "invitations:send",
]);

export function isAdminRole(role?: string | null): role is "ADMIN" | "SUPER_ADMIN" {
  return role === "ADMIN" || role === "SUPER_ADMIN";
}

export function isSuperAdminRole(role?: string | null): role is "SUPER_ADMIN" {
  return role === "SUPER_ADMIN";
}

export function hasPermission(
  role: string | null | undefined,
  permission: PermissionKey
): boolean {
  if (!role || !(role in ROLE_PERMISSIONS)) return false;
  return ROLE_PERMISSIONS[role as UserRole].has(permission);
}

export function requiresStepUpFor(permission: PermissionKey): boolean {
  return SENSITIVE_PERMISSIONS.has(permission);
}

export const ROLE_LABELS: Record<UserRole, string> = {
  USER: "Participant",
  ADMIN: "Committee Admin",
  SUPER_ADMIN: "Super Admin",
};

export const ADMIN_SECURITY_LIMITS = {
  sessionMaxAgeSeconds: 60 * 60 * 12, // 12 hours max
  idleTimeoutSeconds: 60 * 30, // 30 minutes idle timeout
  stepUpTtlSeconds: 60 * 5, // 5 minutes step-up window
  maxFailedLoginAttempts: 5,
  lockoutMinutes: 15,
} as const;
