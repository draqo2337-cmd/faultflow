import { NextResponse } from "next/server";
import { z } from "zod";
import { getTreeById } from "@/data/trees";
import { db } from "@/lib/db";
import { hasHighFailureRate, toPublicVoteStats } from "@/lib/diagnostics/stats";
import { getServerEnv, requireServerSecret } from "@/lib/env";
import { logger } from "@/lib/logger";
import { isSameOriginRequest } from "@/lib/security/origin-check";
import { voteRateLimiter } from "@/lib/security/rate-limit";
import { verifyTurnstile } from "@/lib/security/turnstile";
import {
  computeVoterHash,
  getNetworkKey,
  getVoterIdentity,
  VOTER_COOKIE_MAX_AGE_SECONDS,
  VOTER_COOKIE_NAME,
} from "@/lib/security/vote-dedupe";
import type { DiagnosticNode } from "@/types/diagnostic";

// Note: `export const runtime` is not allowed under Cache Components. This
// handler requires the Node.js runtime (Prisma/SQLite), which is already the
// default for route handlers using Node-only APIs.

const idSchema = z.string().trim().min(1).max(100).regex(/^[a-zA-Z0-9_-]+$/);
const querySchema = z.object({ treeId: idSchema, nodeId: idSchema }).strict();
const voteSchema = z.object({
  treeId: idSchema,
  nodeId: idSchema,
  fixed: z.boolean(),
  /** Major currency units (dollars/pounds), converted to minor units server-side. */
  actualCost: z.number().finite().nonnegative().max(100000).optional(),
  currency: z.enum(["USD", "GBP"]).optional(),
  honeypot: z.string().max(200).optional(),
  turnstileToken: z.string().max(4096).optional(),
}).strict().superRefine((value, context) => {
  if ((value.actualCost === undefined) !== (value.currency === undefined)) {
    context.addIssue({
      code: "custom",
      message: "actualCost and currency must be supplied together",
      path: ["actualCost"],
    });
  }
});

const NO_STORE = { "Cache-Control": "no-store" };

type ErrorCode =
  | "VALIDATION_ERROR"
  | "ORIGIN_REJECTED"
  | "RATE_LIMITED"
  | "BOT_REJECTED"
  | "TURNSTILE_FAILED"
  | "TREE_NOT_FOUND"
  | "INVALID_NODE"
  | "DUPLICATE_VOTE"
  | "SERVER_CONFIG"
  | "INTERNAL_ERROR";

function errorResponse(status: number, code: ErrorCode, message: string, headers: Record<string, string> = {}) {
  return NextResponse.json({ code, error: message }, { status, headers: { ...NO_STORE, ...headers } });
}

function getResolution(treeId: string, nodeId: string): DiagnosticNode | undefined {
  const tree = getTreeById(treeId);
  const node = tree?.nodes[nodeId];
  return node?.type === "resolution_diy" || node?.type === "resolution_pro" ? node : undefined;
}

function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
}

function attachVoterCookie(
  response: NextResponse,
  voter: { cookieToken: string; shouldSetCookie: boolean },
): NextResponse {
  if (voter.shouldSetCookie) {
    response.cookies.set({
      name: VOTER_COOKIE_NAME,
      value: voter.cookieToken,
      httpOnly: true,
      sameSite: "lax",
      secure: getServerEnv().NODE_ENV === "production",
      path: "/",
      maxAge: VOTER_COOKIE_MAX_AGE_SECONDS,
    });
  }
  return response;
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const parsed = querySchema.safeParse({
      treeId: url.searchParams.get("treeId") ?? undefined,
      nodeId: url.searchParams.get("nodeId") ?? undefined,
    });
    if (!parsed.success) return errorResponse(400, "VALIDATION_ERROR", "Invalid vote statistics query.");

    const { treeId, nodeId } = parsed.data;
    if (!getTreeById(treeId)) return errorResponse(404, "TREE_NOT_FOUND", "Diagnostic tree not found.");
    if (!getResolution(treeId, nodeId)) return errorResponse(400, "INVALID_NODE", "Votes are only available at resolution nodes.");

    const aggregate = await db.resolutionAggregate.findUnique({
      where: { treeId_nodeId: { treeId, nodeId } },
    });
    return NextResponse.json(toPublicVoteStats(treeId, nodeId, aggregate ?? undefined), { headers: NO_STORE });
  } catch (error) {
    logger.error("Vote statistics request failed", { error });
    return errorResponse(500, "INTERNAL_ERROR", "Vote statistics are temporarily unavailable.");
  }
}

export async function POST(request: Request) {
  try {
    if (!isSameOriginRequest(request)) {
      return errorResponse(403, "ORIGIN_REJECTED", "This vote request is not from the FaultFlow site.");
    }

    const salt = requireServerSecret("VOTE_HASH_SALT");
    const networkKey = getNetworkKey(request, salt);
    const rate = voteRateLimiter.consume(networkKey);
    if (!rate.allowed) {
      return errorResponse(429, "RATE_LIMITED", "Too many vote requests. Please try again later.", {
        "Retry-After": String(rate.retryAfterSeconds),
      });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return errorResponse(400, "VALIDATION_ERROR", "Request body must be valid JSON.");
    }
    const parsed = voteSchema.safeParse(body);
    if (!parsed.success) return errorResponse(400, "VALIDATION_ERROR", "The vote payload is invalid.");

    const { treeId, nodeId, fixed, actualCost, currency, honeypot, turnstileToken } = parsed.data;
    if (honeypot && honeypot.trim().length > 0) {
      return errorResponse(400, "BOT_REJECTED", "The vote could not be accepted.");
    }
    if (!getTreeById(treeId)) return errorResponse(404, "TREE_NOT_FOUND", "Diagnostic tree not found.");
    if (!getResolution(treeId, nodeId)) {
      return errorResponse(400, "INVALID_NODE", "Votes can only be submitted at resolution nodes.");
    }

    const turnstile = await verifyTurnstile(turnstileToken);
    if (!turnstile.success) {
      return errorResponse(403, "TURNSTILE_FAILED", "Please complete the anti-bot check and try again.");
    }

    const actualCostMinor = actualCost === undefined ? null : Math.round(actualCost * 100);
    const voter = getVoterIdentity(request, networkKey);
    const voterHash = computeVoterHash(salt, voter.identity, treeId, nodeId);

    let aggregate;
    try {
      aggregate = await db.$transaction(async (transaction) => {
        await transaction.voteRecord.create({
          data: {
            treeId,
            nodeId,
            fixed,
            actualCostMinor,
            currency: actualCostMinor === null ? null : currency,
            voterHash,
          },
        });

        const hasCost = actualCostMinor !== null;
        const updated = await transaction.resolutionAggregate.upsert({
          where: { treeId_nodeId: { treeId, nodeId } },
          create: {
            treeId,
            nodeId,
            totalReports: 1,
            fixedCount: fixed ? 1 : 0,
            notFixedCount: fixed ? 0 : 1,
            costReportCount: hasCost ? 1 : 0,
            costSumMinorUsd: hasCost && currency === "USD" ? actualCostMinor : 0,
            costSumMinorGbp: hasCost && currency === "GBP" ? actualCostMinor : 0,
          },
          update: {
            totalReports: { increment: 1 },
            fixedCount: { increment: fixed ? 1 : 0 },
            notFixedCount: { increment: fixed ? 0 : 1 },
            costReportCount: { increment: hasCost ? 1 : 0 },
            costSumMinorUsd: { increment: hasCost && currency === "USD" ? actualCostMinor : 0 },
            costSumMinorGbp: { increment: hasCost && currency === "GBP" ? actualCostMinor : 0 },
          },
        });

        if (hasHighFailureRate(updated) && !updated.needsEditorialReview) {
          return transaction.resolutionAggregate.update({
            where: { id: updated.id },
            data: { needsEditorialReview: true },
          });
        }
        return updated;
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        return attachVoterCookie(
          errorResponse(409, "DUPLICATE_VOTE", "You have already shared feedback for this resolution."),
          voter,
        );
      }
      throw error;
    }

    return attachVoterCookie(
      NextResponse.json(toPublicVoteStats(treeId, nodeId, aggregate), { status: 201, headers: NO_STORE }),
      voter,
    );
  } catch (error) {
    logger.error("Vote submission failed", { error });
    if (error instanceof Error && error.message.includes("Missing required server secret")) {
      return errorResponse(500, "SERVER_CONFIG", "Voting is temporarily unavailable.");
    }
    return errorResponse(500, "INTERNAL_ERROR", "Your vote could not be saved. Please try again later.");
  }
}
