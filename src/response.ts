import type { ToolError } from "./types";

export function toolError(
  code: ToolError["code"],
  message: string,
  field: string | null,
  details: string | null = null,
): ToolError {
  return { code, message, field, details };
}

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
    },
  });
}

export function htmlResponse(body: string): Response {
  return new Response(body, {
    headers: {
      "content-type": "text/html; charset=utf-8",
    },
  });
}

export function rpcResult(id: unknown, result: unknown): Response {
  return jsonResponse({ jsonrpc: "2.0", id: id ?? null, result });
}

export function rpcError(id: unknown, code: number, message: string, data?: unknown): Response {
  return jsonResponse({
    jsonrpc: "2.0",
    id: id ?? null,
    error: {
      code,
      message,
      ...(data === undefined ? {} : { data }),
    },
  });
}
