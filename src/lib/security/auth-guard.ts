import { timingSafeEqual } from "node:crypto";
import { getServerEnv } from "@/lib/env";

export function constantTimeTokenEqual(provided: string, expected: string): boolean {
  const left = Buffer.from(provided, "utf8");
  const right = Buffer.from(expected, "utf8");
  return left.length === right.length && timingSafeEqual(left, right);
}

/** Guard for future admin/moderation routes; fail closed when unconfigured. */
export function isAdminAuthorized(
  request: Request,
  expectedToken = getServerEnv().ADMIN_API_TOKEN,
): boolean {
  if (!expectedToken) return false;
  const authorization = request.headers.get("authorization");
  const provided = authorization?.replace(/^Bearer\s+/i, "") || request.headers.get("x-admin-token");
  return Boolean(provided && constantTimeTokenEqual(provided, expectedToken));
}
