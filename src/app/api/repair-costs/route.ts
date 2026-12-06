import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getServerEnv, requireServerSecret } from "@/lib/env";
import { logger } from "@/lib/logger";
import {
  isRepairCity,
  isRepairCountryCurrencyPair,
  normalizeRepairCity,
  REPAIR_APPLIANCE_SLUGS,
  REPAIR_BRAND_SLUGS,
  REPAIR_COUNTRY_CODES,
  REPAIR_CURRENCY_VALUES,
  REPAIR_DIY_OR_PRO_VALUES,
  REPAIR_ERROR_CODE_PATTERN,
  REPAIR_FAULT_IDS,
} from "@/lib/repair-costs";
import { isSameOriginRequest } from "@/lib/security/origin-check";
import { repairCostRateLimiter } from "@/lib/security/rate-limit";
import {
  computeVoterHash,
  getNetworkKey,
  getVoterIdentity,
  VOTER_COOKIE_MAX_AGE_SECONDS,
  VOTER_COOKIE_NAME,
} from "@/lib/security/vote-dedupe";

const MAX_BODY_BYTES = 4096;
const NO_STORE = { "Cache-Control": "no-store" };
const citySchema = z.string().transform(normalizeRepairCity).refine(isRepairCity);
const optionalCodeSchema = z.string().trim().regex(REPAIR_ERROR_CODE_PATTERN).optional();
const amountSchema = z.number().finite().gt(0).lte(100000).refine((amount) => {
  const minorUnits = amount * 100;
  return Math.abs(minorUnits - Math.round(minorUnits)) < 1e-7;
});

const reportSchema = z.object({
  appliance: z.enum(REPAIR_APPLIANCE_SLUGS),
  brand: z.enum(REPAIR_BRAND_SLUGS).optional(),
  faultCategory: z.enum(REPAIR_FAULT_IDS),
  errorCode: optionalCodeSchema,
  city: citySchema,
  country: z.enum(REPAIR_COUNTRY_CODES),
  currency: z.enum(REPAIR_CURRENCY_VALUES),
  amount: amountSchema,
  diyOrPro: z.enum(REPAIR_DIY_OR_PRO_VALUES),
}).strict();

const querySchema = z.object({
  appliance: z.enum(REPAIR_APPLIANCE_SLUGS),
  faultCategory: z.enum(REPAIR_FAULT_IDS),
  country: z.enum(REPAIR_COUNTRY_CODES),
  currency: z.enum(REPAIR_CURRENCY_VALUES),
  city: citySchema.optional(),
  brand: z.enum(REPAIR_BRAND_SLUGS).optional(),
  errorCode: optionalCodeSchema,
}).strict();

type ErrorCode = "ORIGIN_REJECTED" | "RATE_LIMITED" | "VALIDATION_ERROR" | "DUPLICATE_REPORT" | "SERVER_CONFIG" | "INTERNAL_ERROR";

function errorResponse(status: number, code: ErrorCode, message: string, headers: Record<string, string> = {}) {
  return NextResponse.json({ code, error: message }, { status, headers: { ...NO_STORE, ...headers } });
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

function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
}

class RequestTooLargeError extends Error {}

async function readBoundedBody(request: Request): Promise<string> {
  const contentLength = request.headers.get("content-length");
  if (contentLength && /^\d+$/.test(contentLength) && Number(contentLength) > MAX_BODY_BYTES) {
    throw new RequestTooLargeError();
  }
  if (!request.body) return "";

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > MAX_BODY_BYTES) {
        await reader.cancel();
        throw new RequestTooLargeError();
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const body = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder("utf-8", { fatal: true }).decode(body);
}

function hasOnlySingleKnownQueryValues(url: URL): boolean {
  const allowed = new Set(["appliance", "faultCategory", "country", "currency", "city", "brand", "errorCode"]);
  for (const key of url.searchParams.keys()) {
    if (!allowed.has(key) || url.searchParams.getAll(key).length !== 1) return false;
  }
  return true;
}

export async function POST(request: Request) {
  let stage = "origin-check";
  try {
    if (!isSameOriginRequest(request)) {
      return errorResponse(403, "ORIGIN_REJECTED", "This report request is not from the FaultFlow site.");
    }

    stage = "read-secret";
    const salt = requireServerSecret("VOTE_HASH_SALT");
    stage = "network-key";
    const networkKey = getNetworkKey(request, salt);
    stage = "consume-rate-limit";
    const rate = repairCostRateLimiter.consume(networkKey);
    if (!rate.allowed) {
      return errorResponse(429, "RATE_LIMITED", "Too many reports. Please try again later.", {
        "Retry-After": String(rate.retryAfterSeconds),
      });
    }

    stage = "parse-body";
    let rawBody: string;
    try {
      rawBody = await readBoundedBody(request);
    } catch (error) {
      if (error instanceof RequestTooLargeError) {
        return errorResponse(413, "VALIDATION_ERROR", "The report request is too large.");
      }
      return errorResponse(400, "VALIDATION_ERROR", "Request body must be valid JSON.");
    }

    let body: unknown;
    try {
      body = JSON.parse(rawBody);
    } catch {
      return errorResponse(400, "VALIDATION_ERROR", "Request body must be valid JSON.");
    }
    const parsed = reportSchema.safeParse(body);
    if (!parsed.success || !isRepairCountryCurrencyPair(parsed.data.country, parsed.data.currency)) {
      return errorResponse(400, "VALIDATION_ERROR", "Please check the repair-cost report fields and try again.");
    }

    const { appliance, brand, faultCategory, errorCode, city, country, currency, amount, diyOrPro } = parsed.data;
    const voter = getVoterIdentity(request, networkKey);
    const voterHash = computeVoterHash(
      salt,
      voter.identity,
      `${appliance}|${faultCategory}|${country}|${city}`,
      "repair-cost-report",
    );

    stage = "persist";
    try {
      await db.repairCostReport.create({
        data: {
          appliance,
          brand: brand ?? null,
          faultCategory,
          errorCode: errorCode ?? null,
          city,
          country,
          currency,
          amountMinor: Math.round(amount * 100),
          diyOrPro,
          voterHash,
        },
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        return attachVoterCookie(
          errorResponse(409, "DUPLICATE_REPORT", "You have already shared a report for this repair scope."),
          voter,
        );
      }
      throw error;
    }

    return attachVoterCookie(NextResponse.json({ success: true }, { status: 201, headers: NO_STORE }), voter);
  } catch (error) {
    logger.error("Repair-cost report submission failed", {
      stage,
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    if (error instanceof Error && error.message.includes("Missing required server secret")) {
      return errorResponse(500, "SERVER_CONFIG", "Repair-cost reporting is temporarily unavailable.");
    }
    return errorResponse(500, "INTERNAL_ERROR", "The report could not be saved. Please try again later.");
  }
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    if (!hasOnlySingleKnownQueryValues(url)) {
      return errorResponse(400, "VALIDATION_ERROR", "Invalid repair-cost report query.");
    }
    const parsed = querySchema.safeParse(Object.fromEntries(url.searchParams.entries()));
    if (!parsed.success || !isRepairCountryCurrencyPair(parsed.data.country, parsed.data.currency)) {
      return errorResponse(400, "VALIDATION_ERROR", "Invalid repair-cost report query.");
    }

    const { appliance, faultCategory, country, currency, city, brand, errorCode } = parsed.data;
    const where = {
      appliance,
      faultCategory,
      country,
      currency,
      ...(city ? { city } : {}),
      ...(brand ? { brand } : {}),
      ...(errorCode ? { errorCode } : {}),
    };
    const aggregate = await db.repairCostReport.aggregate({
      where,
      _count: { _all: true },
      _min: { amountMinor: true },
      _max: { amountMinor: true },
    });
    const count = aggregate._count._all;
    let medianMinor: number | null = null;
    if (count >= 5) {
      const lowerIndex = Math.floor((count - 1) / 2);
      const middleRows = await db.repairCostReport.findMany({
        where,
        select: { amountMinor: true },
        orderBy: { amountMinor: "asc" },
        skip: lowerIndex,
        take: count % 2 === 0 ? 2 : 1,
      });
      const middleTotal = middleRows.reduce((sum, row) => sum + row.amountMinor, 0);
      medianMinor = middleTotal / middleRows.length;
    }

    return NextResponse.json({
      appliance,
      faultCategory,
      country,
      city: city ?? null,
      currency,
      count,
      median: medianMinor === null ? null : medianMinor / 100,
      min: count < 5 || aggregate._min.amountMinor === null ? null : aggregate._min.amountMinor / 100,
      max: count < 5 || aggregate._max.amountMinor === null ? null : aggregate._max.amountMinor / 100,
      earlyData: count < 5,
    }, { headers: NO_STORE });
  } catch (error) {
    logger.error("Repair-cost statistics request failed", {
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    return errorResponse(500, "INTERNAL_ERROR", "Repair-cost statistics are temporarily unavailable.");
  }
}
