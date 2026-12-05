import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireServerSecret } from "@/lib/env";
import { logger } from "@/lib/logger";
import { CONTACT_CATEGORY_VALUES } from "@/lib/contact-categories";
import { isSameOriginRequest } from "@/lib/security/origin-check";
import { contactRateLimiter } from "@/lib/security/rate-limit";
import { getNetworkKey } from "@/lib/security/vote-dedupe";

const optionalText = (max: number) =>
  z.string().trim().max(max).optional().transform((value) => value || null);

const contactSchema = z.object({
  category: z.enum(CONTACT_CATEGORY_VALUES),
  name: optionalText(100),
  email: z.union([z.string().trim().max(254).email(), z.literal("")]).optional()
    .transform((value) => value || null),
  applianceBrand: optionalText(100),
  modelOrCode: optionalText(160),
  pageUrl: optionalText(512),
  message: z.string().trim().min(20).max(4000),
  website: z.string().max(200).optional(),
}).strict();

const NO_STORE = { "Cache-Control": "no-store" };

type ContactErrorCode =
  | "ORIGIN_REJECTED"
  | "RATE_LIMITED"
  | "VALIDATION_ERROR"
  | "BOT_REJECTED"
  | "SERVER_CONFIG"
  | "INTERNAL_ERROR";

function errorResponse(status: number, code: ContactErrorCode, message: string, headers: Record<string, string> = {}) {
  return NextResponse.json({ code, error: message }, { status, headers: { ...NO_STORE, ...headers } });
}

export async function POST(request: Request) {
  let stage = "origin-check";
  try {
    if (!isSameOriginRequest(request)) {
      return errorResponse(403, "ORIGIN_REJECTED", "This contact request is not from the FaultFlow site.");
    }

    stage = "read-secret";
    const salt = requireServerSecret("VOTE_HASH_SALT");
    stage = "network-key";
    const networkKey = getNetworkKey(request, salt);
    stage = "consume-rate-limit";
    const rate = contactRateLimiter.consume(networkKey);
    if (!rate.allowed) {
      return errorResponse(429, "RATE_LIMITED", "Too many messages. Please try again later.", {
        "Retry-After": String(rate.retryAfterSeconds),
      });
    }

    stage = "parse-body";
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return errorResponse(400, "VALIDATION_ERROR", "Request body must be valid JSON.");
    }

    const parsed = contactSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse(400, "VALIDATION_ERROR", "Please check the contact form fields and try again.");
    }
    if (parsed.data.website?.trim()) {
      return errorResponse(400, "BOT_REJECTED", "The message could not be accepted.");
    }

    stage = "persist";
    await db.contactSubmission.create({
      data: {
        category: parsed.data.category,
        name: parsed.data.name,
        email: parsed.data.email,
        applianceBrand: parsed.data.applianceBrand,
        modelOrCode: parsed.data.modelOrCode,
        pageUrl: parsed.data.pageUrl,
        message: parsed.data.message,
      },
    });

    return NextResponse.json({ success: true }, { status: 201, headers: NO_STORE });
  } catch (error) {
    logger.error("Contact submission failed", {
      stage,
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    if (error instanceof Error && error.message.includes("Missing required server secret")) {
      return errorResponse(500, "SERVER_CONFIG", "The contact form is temporarily unavailable.");
    }
    return errorResponse(500, "INTERNAL_ERROR", "Your message could not be saved. Please try again later.");
  }
}
