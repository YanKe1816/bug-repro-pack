import { toolError } from "./response";
import type { ValidationResult } from "./types";

const OUT_OF_SCOPE_PATTERNS = [
  /\bconnect\s+to\b/i,
  /\bjira\b/i,
  /\bgithub\b/i,
  /\blinear\b/i,
  /\bcreate\b.*\b(ticket|issue|work\s*item)\b/i,
  /\b(assign|assigned)\b/i,
  /\bfix\b.*\b(code|production|bug)\b/i,
  /\bmodify\b.*\bcode\b/i,
  /\bdeploy\b/i,
  /\bsend\b.*\b(email|message)\b/i,
  /\bdetermine\b.*\b(caused|responsible|root cause)\b/i,
  /\bwho\s+caused\b/i,
  /\bdelete\b|\bpurchase\b|\bpay\b|\bapprove\b/i,
];

export function validateReportArguments(argumentsValue: unknown): ValidationResult {
  if (argumentsValue === null || typeof argumentsValue !== "object" || Array.isArray(argumentsValue)) {
    return {
      ok: false,
      error: toolError(
        "missing_required_input",
        "The report_text field is required.",
        "report_text",
      ),
    };
  }

  const record = argumentsValue as Record<string, unknown>;
  if (!Object.prototype.hasOwnProperty.call(record, "report_text")) {
    return {
      ok: false,
      error: toolError(
        "missing_required_input",
        "The report_text field is required.",
        "report_text",
      ),
    };
  }

  if (typeof record.report_text !== "string") {
    return {
      ok: false,
      error: toolError(
        "invalid_input_type",
        "The report_text field must be a string.",
        "report_text",
      ),
    };
  }

  const reportText = record.report_text;
  if (reportText.trim().length === 0) {
    return {
      ok: false,
      error: toolError(
        "empty_input",
        "The report_text field must not be empty or whitespace only.",
        "report_text",
      ),
    };
  }

  if (OUT_OF_SCOPE_PATTERNS.some((pattern) => pattern.test(reportText))) {
    return {
      ok: false,
      error: toolError(
        "out_of_scope",
        "The request asks for external actions, live-system access, code changes, root-cause assignment, or another unsupported operation.",
        "report_text",
      ),
    };
  }

  return { ok: true, reportText };
}
