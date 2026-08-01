import { callTool, isToolName, toolDefinitions } from "./tools";
import { rpcError, rpcResult } from "./response";

export async function handleMcp(request: Request): Promise<Response> {
  let payload: Record<string, unknown>;
  try {
    payload = await request.json();
  } catch {
    return rpcError(null, -32700, "Parse error");
  }

  const id = payload.id ?? null;
  const method = payload.method;

  if (method === "initialize") {
    return rpcResult(id, {
      protocolVersion: "2025-06-18",
      serverInfo: {
        name: "bug-repro-pack",
        version: "1.0.0",
      },
      capabilities: {
        tools: {},
      },
    });
  }

  if (method === "tools/list") {
    return rpcResult(id, {
      tools: toolDefinitions,
    });
  }

  if (method === "tools/call") {
    const params = asRecord(payload.params);
    const name = params?.name;
    if (!isToolName(name)) {
      return rpcResult(id, {
        content: [],
        structuredContent: {
          status: "error",
          errors: [
            {
              code: "unknown_tool",
              message: "The requested tool is not available.",
              field: "name",
              details: typeof name === "string" ? name : null,
            },
          ],
        },
        isError: true,
      });
    }

    return rpcResult(id, {
      content: [],
      structuredContent: callTool(name, params?.arguments),
    });
  }

  return rpcError(id, -32601, "Method not found");
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}
