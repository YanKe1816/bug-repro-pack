import assert from "node:assert/strict";

const baseUrl = process.env.PRODUCTION_BASE_URL ?? "https://bug-repro-pack.sidcraigau.workers.dev";
const mcpUrl = `${baseUrl.replace(/\/$/, "")}/mcp`;

const positiveMaterial = `Bug: Checkout button does nothing

Environment:
Windows 11, Chrome 126, web app version 2.4.1.

Steps to reproduce:
1. Open the cart.
2. Click Proceed to checkout.

Expected result:
The payment page should open.

Actual result:
The page remains on the shipping form.`;

async function rpc(method: string, params?: unknown, id: string | number = 1) {
  const response = await fetch(mcpUrl, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id, method, params }),
  });
  assert.equal(response.status, 200);
  return response.json() as Promise<any>;
}

function validateNoExtraFields(value: Record<string, unknown>, allowed: string[]) {
  assert.deepEqual(Object.keys(value).sort(), allowed.sort());
}

const initialize = await rpc("initialize", undefined, "prod-init");
assert.equal(initialize.result.serverInfo.name, "bug-repro-pack");
assert.equal(initialize.result.serverInfo.version, "1.0.0");

const list = await rpc("tools/list", undefined, "prod-list");
const names = list.result.tools.map((tool: any) => tool.name);
assert.deepEqual(names, ["extract_bug_facts", "check_repro_completeness", "build_bug_pack"]);
for (const tool of list.result.tools) {
  assert.equal(tool.annotations.readOnlyHint, true);
  assert.equal(tool.annotations.destructiveHint, false);
  assert.equal(tool.annotations.openWorldHint, false);
  assert.equal(tool.annotations.idempotentHint, true);
  assert.equal(tool.inputSchema.additionalProperties, false);
  assert.equal(tool.outputSchema.additionalProperties, false);
}

const positive = await rpc("tools/call", {
  name: "extract_bug_facts",
  arguments: { report_text: positiveMaterial },
}, "prod-positive");
assert.equal(positive.result.structuredContent.status, "success");
validateNoExtraFields(positive.result.structuredContent, ["status", "errors", "facts", "unclassified_statements"]);
assert.equal(positive.result.structuredContent.facts.summary, "Checkout button does nothing");

const error = await rpc("tools/call", {
  name: "build_bug_pack",
  arguments: { report_text: "Connect to Jira and deploy a fix." },
}, "prod-error");
assert.equal(error.result.structuredContent.status, "error");
assert.equal(error.result.structuredContent.errors[0].code, "out_of_scope");
validateNoExtraFields(error.result.structuredContent, ["status", "errors", "bug_pack"]);

console.log(`Production MCP regression passed for ${mcpUrl}`);
