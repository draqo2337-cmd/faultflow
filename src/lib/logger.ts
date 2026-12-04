/**
 * Structured server-side JSON logger.
 *
 * - One JSON object per line: { ts, level, msg, ...context }.
 * - Sensitive keys (tokens, secrets, hashes, cookies) are redacted before output.
 * - Logging must never throw: every emit is wrapped in try/catch.
 * - Intended for server-side use only; never send stack traces or this
 *   logger's output to the client (API responses stay generic).
 */

export type LogLevel = "debug" | "info" | "warn" | "error";

const LEVELS: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

function resolveMinLevel(): LogLevel {
  const override = process.env.LOG_LEVEL;
  if (override === "debug" || override === "info" || override === "warn" || override === "error") {
    return override;
  }
  return process.env.NODE_ENV === "development" ? "debug" : "info";
}

const SENSITIVE_KEY_PATTERN =
  /(pass(word)?|secret|token|salt|authorization|cookie|api[-_]?key|voterhash|voter[-_]?hash|hash|turnstile)/i;

function redact(value: unknown, depth = 0): unknown {
  // Pass Error instances through untouched so the JSON serializer can render
  // their name/message/stack — redacting them would silently produce {}.
  if (value instanceof Error || depth > 4 || value === null || typeof value !== "object") {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => redact(item, depth + 1));
  }
  const output: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
    output[key] = SENSITIVE_KEY_PATTERN.test(key) ? "[REDACTED]" : redact(item, depth + 1);
  }
  return output;
}

/** Redacts sensitive keys at the top level of a metadata record. */
function redactRecord(record: LogMeta): LogMeta {
  const output: LogMeta = {};
  for (const [key, item] of Object.entries(record)) {
    // Never wrap an Error in redact(): it has no enumerable own properties
    // and would collapse to {}. errorSerializer renders it instead.
    output[key] =
      item instanceof Error
        ? item
        : SENSITIVE_KEY_PATTERN.test(key)
          ? "[REDACTED]"
          : redact(item, 0);
  }
  return output;
}

/** JSON.stringify replacer that renders Error instances as structured fields. */
function errorSerializer(_key: string, value: unknown): unknown {
  if (value instanceof Error) {
    return {
      name: value.name,
      message: value.message,
      stack: value.stack,
    };
  }
  return value;
}

export type LogMeta = Record<string, unknown>;

export interface Logger {
  debug(message: string, meta?: LogMeta): void;
  info(message: string, meta?: LogMeta): void;
  warn(message: string, meta?: LogMeta): void;
  error(message: string, meta?: LogMeta): void;
  /** Returns a logger that merges the given bindings into every entry. */
  child(bindings: LogMeta): Logger;
}

function emit(level: LogLevel, message: string, bindings: LogMeta, meta?: LogMeta): void {
  try {
    if (LEVELS[level] < LEVELS[resolveMinLevel()]) return;
    const entry = {
      ts: new Date().toISOString(),
      level,
      msg: message,
      ...redactRecord({ ...bindings, ...meta }),
    };
    const line = JSON.stringify(entry, errorSerializer);
    const sink = level === "debug" ? console.log : console[level];
    (sink as (line: string) => void)(line);
  } catch {
    // Swallow logging failures by design — never break app flow from a log call.
  }
}

function createLogger(bindings: LogMeta = {}): Logger {
  return {
    debug(message, meta) {
      emit("debug", message, bindings, meta);
    },
    info(message, meta) {
      emit("info", message, bindings, meta);
    },
    warn(message, meta) {
      emit("warn", message, bindings, meta);
    },
    error(message, meta) {
      emit("error", message, bindings, meta);
    },
    child(extraBindings) {
      return createLogger({ ...bindings, ...extraBindings });
    },
  };
}

export const logger: Logger = createLogger();
