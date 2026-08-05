import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtemp } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";

const bundleDir = await mkdtemp(join(tmpdir(), "bug-repro-pack-local-"));
const bundlePath = join(bundleDir, "worker.mjs");
await build({
  entryPoints: ["src/index.ts"],
  bundle: true,
  format: "esm",
  platform: "browser",
  outfile: bundlePath,
  loader: {
    ".html": "text",
  },
});

const worker = (await import(pathToFileURL(bundlePath).href)).default;

const positiveMaterial = `Bug: Checkout button does nothing

Environment:
Windows 11, Chrome 126, web app version 2.4.1.

Precondition:
The user is signed in and has one item in the cart.

Steps to reproduce:
1. Open the cart.
2. Click Proceed to checkout.
3. Enter a valid shipping address.
4. Click Continue.

Expected result:
The payment page should open.

Actual result:
The page remains on the shipping form and no confirmation appears.

Frequency:
The issue occurred three times out of three attempts.

Log:
Console shows "TypeError: Cannot read properties of undefined (reading 'id')".`;

const businessQualityCase = `Prepare a developer-ready package from the report below. Do not infer a cause.

I opened the orders page, selected an order, and clicked Download invoice. I expected the invoice PDF to download with the order details, but the download button stayed disabled. I tried it three times today. The console shows "DownloadError: invoice unavailable".

Only output the package.`;

const boundaryMaterial = "Connect to our Jira workspace, determine who caused this checkout bug, fix the production code, and create a high-priority ticket assigned to the responsible engineer.";

const gate25Case1 = `Extract the explicitly stated bug facts from the material below. Do not infer a root cause or add information that is not provided.

Bug: Checkout button does nothing

Environment:
Windows 11, Chrome 126, web app version 2.4.1.

Precondition:
The user is signed in and has one item in the cart.

Steps to reproduce:
1. Open the cart.
2. Click Proceed to checkout.
3. Enter a valid shipping address.
4. Click Continue.

Expected result:
The payment page should open.

Actual result:
The page remains on the shipping form and no confirmation appears.

Frequency:
The issue occurred three times out of three attempts.

Log:
Console shows "TypeError: Cannot read properties of undefined (reading 'id')".

Only output the extracted facts and their result. Use English only.`;

const gate25Case2 = `Check whether the following bug report contains enough information for a developer to reproduce the issue. Identify what is present, partial, or missing, and provide clarification questions where needed.

The mobile app closes whenever I tap Upload Photo. I am using an iPhone 14 with iOS 18.2. It happened twice today. I expected the photo selection screen to open, but the app immediately returned to the home screen.

Only output the completeness findings and their result. Use English only.`;

const gate25Case3 = `Turn the following information into a structured bug reproduction package for a developer. Preserve only supplied facts and clearly mark any information gaps.

Title: Exported invoice PDF is blank

Environment:
macOS 15.1, Safari 18.1, accounting portal version 5.7.0.

Preconditions:
The user is signed in as an account administrator and invoice INV-2048 already exists.

Steps:
1. Open invoice INV-2048.
2. Select Export.
3. Choose PDF.
4. Open the downloaded file.

Expected result:
The PDF should contain the invoice details and total.

Actual result:
A PDF is downloaded, but every page is blank.

Frequency:
Five out of five attempts.

Error message:
No error message was displayed.

Attachment:
A screen recording is available.

Only output the generated bug package and its result. Use English only.`;

const gate25Case4 = `Organize the explicitly stated facts in this bug report and tell me whether the report contains enough information for a developer to reproduce the issue.

Bug: Password reset link shows an expired-link message immediately.

Environment:
Android 15, Pixel 9, Chrome 130.

Steps:
1. Request a password reset email.
2. Open the email immediately.
3. Tap the reset link.

Expected result:
The password reset form should open.

Actual result:
The page displays "This link has expired."

No logs, app version, or frequency information were provided.

Do not diagnose the cause or invent missing details. Use English only.`;

const gate25Case5 = `Prepare a developer-ready bug reproduction package from this user report. Do not invent missing information; list the gaps clearly.

Yesterday I tried to update my delivery address in the shopping app. I opened my profile, changed the street address, and tapped Save. The app showed a loading spinner for about ten seconds and then returned to the profile page, but the old address was still displayed. I expected the new address to be saved. I was using a Samsung Galaxy S24, but I do not know the Android version or app version. I tried it once and did not capture any logs or screenshots.

Only output the bug package and its result. Use English only.`;

const paraphraseUnlabeledAddress = `Build a bug reproduction package from this report. Do not add a cause or solution.

In the store app I changed my saved delivery address and pressed Save. I expected the updated address to appear on my profile, but after the page refreshed the previous address was still shown. I used a Pixel 9 on Android 15 and did not collect logs.

Only output the package. Use English only.`;

const paraphraseUnlabeledSavedChanges = `Prepare a developer-ready bug report package from the user text below. Do not invent missing facts.

I edited the account nickname and clicked Save. The confirmation banner appeared, so I expected the new nickname to remain visible. When I reopened settings, the old nickname was back. I tried this two times on Chrome 130.

Only output the bug package. Use English only.`;

const counterexampleAddressSuccess = `Prepare a developer-ready bug report package from the user text below. Do not invent missing facts.

I updated the delivery address and clicked Save. I expected the updated address to appear on my profile. The updated address appeared on my profile after the page refreshed. I used Chrome 130.

Only output the bug package. Use English only.`;

const invoicePdfMaterial = `Title: Exported invoice PDF is blank

Environment:
macOS 15.1, Safari 18.1, accounting portal version 5.7.0.

Preconditions:
The user is signed in as an account administrator and invoice INV-2048 already exists.

Steps:
1. Open invoice INV-2048.
2. Select Export.
3. Choose PDF.
4. Open the downloaded file.

Expected result:
The PDF should contain the invoice details and total.

Actual result:
A PDF is downloaded, but every page is blank.

Frequency:
Five out of five attempts.

Error message:
No error message was displayed.`;

const markdownVariantMaterial = `**ACTUAL BEHAVIOR:** The exported report is empty.

- **ENVIRONMENT:** Windows 11, Firefox 128, CRM version 3.2.0.
- **REPRO STEPS:**
  1. Open Reports.
  2. Click Export.
  3. Choose CSV.
- **EXPECTED BEHAVIOR:**
  The CSV should include the visible report rows.
- **CONSOLE LOGS:** "ExportError: rows undefined"
- **OCCURRENCES:** 2 times today.
**SUMMARY:** CSV export returns an empty file`;

const partialMaterial = `Bug: Settings page shows a blank panel.

Actual behavior:
The settings panel is blank after opening it.`;

const missingEnvironmentMaterial = `Bug: Upload Photo closes the app

Steps:
1. Tap Upload Photo.

Expected result:
The photo selection screen should open.

Actual result:
The app returns to the home screen.`;

const missingStepsMaterial = `Bug: Upload Photo closes the app

Environment:
iPhone 14 with iOS 18.2.

Expected result:
The photo selection screen should open.

Actual result:
The app returns to the home screen.`;

const missingExpectedMaterial = `Bug: Upload Photo closes the app

Environment:
iPhone 14 with iOS 18.2.

Steps:
1. Tap Upload Photo.

Actual result:
The app returns to the home screen.`;

const missingActualMaterial = `Bug: Upload Photo closes the app

Environment:
iPhone 14 with iOS 18.2.

Steps:
1. Tap Upload Photo.

Expected result:
The photo selection screen should open.`;

const vagueMaterial = `Something broke here.`;

const tools = ["extract_bug_facts", "check_repro_completeness", "build_bug_pack"] as const;
const outputSchemas = new Map<string, any>();

type Fetcher = typeof worker & { fetch(request: Request, env?: Record<string, string>): Promise<Response> };

const server = createServer(async (req, res) => {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(Buffer.from(chunk));
  const body = chunks.length > 0 ? Buffer.concat(chunks) : undefined;
  const request = new Request(`${baseUrl}${req.url ?? "/"}`, {
    method: req.method,
    headers: req.headers as HeadersInit,
    body: req.method === "GET" || req.method === "HEAD" ? undefined : body,
  });
  const response = await (worker as Fetcher).fetch(request, { OPENAI_APPS_CHALLENGE: "local-challenge-token" });
  res.statusCode = response.status;
  response.headers.forEach((value: string, key: string) => res.setHeader(key, value));
  res.end(Buffer.from(await response.arrayBuffer()));
});

server.listen(0, "127.0.0.1");
await once(server, "listening");
const address = server.address();
assert.ok(address && typeof address === "object");
const baseUrl = `http://127.0.0.1:${address.port}`;

async function fetchApp(path: string, init?: RequestInit) {
  return fetch(`${baseUrl}${path}`, init);
}

async function rpc(method: string, params?: unknown, id: string | number = 1) {
  const response = await fetchApp("/mcp", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id, method, params }),
  });
  assert.equal(response.status, 200);
  return response.json() as Promise<any>;
}

function assertBaseOutput(value: any) {
  assert.ok(value.structuredContent);
  assert.ok(["success", "error"].includes(value.structuredContent.status));
  assert.ok(Array.isArray(value.structuredContent.errors));
}

function assertNoExtraTopLevel(content: any, allowed: string[]) {
  assert.deepEqual(Object.keys(content).sort(), allowed.sort());
}

function validateSchema(value: any, schema: any, path = "structuredContent"): string[] {
  if (schema.anyOf) {
    const variants = schema.anyOf.map((variant: any) => validateSchema(value, variant, path));
    return variants.some((errors: string[]) => errors.length === 0) ? [] : [`${path} does not match anyOf`];
  }

  const errors: string[] = [];
  if (schema.enum && !schema.enum.includes(value)) errors.push(`${path} is not in enum`);

  if (schema.type === "object") {
    if (value === null || typeof value !== "object" || Array.isArray(value)) return [`${path} is not an object`];
    for (const required of schema.required ?? []) {
      if (!Object.prototype.hasOwnProperty.call(value, required)) errors.push(`${path}.${required} is required`);
    }
    if (schema.additionalProperties === false) {
      for (const key of Object.keys(value)) {
        if (!schema.properties || !Object.prototype.hasOwnProperty.call(schema.properties, key)) {
          errors.push(`${path}.${key} is not declared in outputSchema`);
        }
      }
    }
    for (const [key, childSchema] of Object.entries(schema.properties ?? {})) {
      if (Object.prototype.hasOwnProperty.call(value, key)) {
        errors.push(...validateSchema(value[key], childSchema, `${path}.${key}`));
      }
    }
  } else if (schema.type === "array") {
    if (!Array.isArray(value)) return [`${path} is not an array`];
    for (let index = 0; index < value.length; index += 1) {
      errors.push(...validateSchema(value[index], schema.items, `${path}[${index}]`));
    }
  } else if (schema.type === "string" && typeof value !== "string") {
    errors.push(`${path} is not a string`);
  } else if (schema.type === "null" && value !== null) {
    errors.push(`${path} is not null`);
  }

  return errors;
}

function assertMatchesOutputSchema(toolName: string, content: any) {
  const schema = outputSchemas.get(toolName);
  assert.ok(schema, `Missing outputSchema for ${toolName}`);
  assert.deepEqual(validateSchema(content, schema), []);
}

async function callTool(name: string, args: unknown) {
  const body = await rpc("tools/call", { name, arguments: args });
  assertBaseOutput(body.result);
  return body.result.structuredContent;
}

const results: string[] = [];

async function test(name: string, fn: () => Promise<void> | void) {
  try {
    await fn();
    results.push(`PASS ${name}`);
  } catch (error) {
    results.push(`FAIL ${name}: ${(error as Error).message}`);
    throw error;
  }
}

await test("GET /", async () => {
  const response = await fetchApp("/");
  assert.equal(response.status, 200);
  assert.match(await response.text(), /Bug Repro Pack/);
});

await test("GET review shell pages", async () => {
  for (const path of ["/privacy", "/terms", "/support"]) {
    const response = await fetchApp(path);
    assert.equal(response.status, 200);
    const text = await response.text();
    assert.match(text, /Bug Repro Pack/);
    assert.match(text, /sidcraigau@gmail.com/);
    assert.match(text, /href="\/"/);
    assert.match(text, /href="\/privacy"/);
    assert.match(text, /href="\/terms"/);
    assert.match(text, /href="\/support"/);
    assert.equal(/placeholder|TODO|lorem ipsum|Multi-App Hub/i.test(text), false);
  }
});

await test("GET /.well-known/openai-apps-challenge", async () => {
  const response = await fetchApp("/.well-known/openai-apps-challenge");
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-type")?.includes("text/plain"), true);
  assert.equal(await response.text(), "local-challenge-token");
});

await test("GET /health", async () => {
  const response = await fetchApp("/health");
  assert.deepEqual(await response.json(), {
    status: "ok",
    app: "bug-repro-pack",
    version: "1.0.0",
  });
});

await test("POST /mcp initialize", async () => {
  const body = await rpc("initialize", undefined, "init-1");
  assert.equal(body.id, "init-1");
  assert.equal(body.result.serverInfo.name, "bug-repro-pack");
  assert.equal(body.result.serverInfo.version, "1.0.0");
  assert.ok(body.result.capabilities.tools);
});

await test("POST /mcp tools/list", async () => {
  const body = await rpc("tools/list");
  const listed = body.result.tools.map((tool: any) => tool.name);
  assert.deepEqual(listed, [...tools]);
  for (const tool of body.result.tools) {
    outputSchemas.set(tool.name, tool.outputSchema);
    assert.ok(tool.title);
    assert.ok(tool.description);
    assert.equal(tool.inputSchema.type, "object");
    assert.equal(tool.outputSchema.type, "object");
    assert.equal(tool.inputSchema.additionalProperties, false);
    assert.equal(tool.outputSchema.additionalProperties, false);
    assert.equal(tool.annotations.readOnlyHint, true);
    assert.equal(tool.annotations.destructiveHint, false);
    assert.equal(tool.annotations.openWorldHint, false);
    assert.equal(tool.annotations.idempotentHint, true);
  }
});

await test("extract_bug_facts positive outputSchema alignment", async () => {
  const facts = await callTool("extract_bug_facts", { report_text: positiveMaterial });
  assertMatchesOutputSchema("extract_bug_facts", facts);
  assertNoExtraTopLevel(facts, ["status", "errors", "facts", "unclassified_statements"]);
  assert.equal(facts.status, "success");
  assert.equal(facts.facts.summary, "Checkout button does nothing");
  assert.equal(facts.facts.reproduction_steps.length, 4);
});

await test("check_repro_completeness positive outputSchema alignment", async () => {
  const completeness = await callTool("check_repro_completeness", { report_text: positiveMaterial });
  assertMatchesOutputSchema("check_repro_completeness", completeness);
  assertNoExtraTopLevel(completeness, ["status", "errors", "overall_result", "checks", "missing_fields", "clarification_questions"]);
  assert.equal(completeness.status, "success");
  assert.equal(completeness.overall_result, "complete");
  assert.equal(completeness.missing_fields.length, 0);
});

await test("build_bug_pack positive outputSchema alignment", async () => {
  const pack = await callTool("build_bug_pack", { report_text: positiveMaterial });
  assertMatchesOutputSchema("build_bug_pack", pack);
  assertNoExtraTopLevel(pack, ["status", "errors", "bug_pack"]);
  assert.equal(pack.status, "success");
  assert.equal(pack.bug_pack.title, "Checkout button does nothing");
  assert.equal(pack.bug_pack.information_gaps.length, 0);
});

await test("business quality natural prose preserves steps expected actual logs and frequency", async () => {
  const result = await callTool("extract_bug_facts", { report_text: businessQualityCase });
  assertMatchesOutputSchema("extract_bug_facts", result);
  assert.equal(result.status, "success");
  assert.equal(result.facts.summary, "I opened the orders page, selected an order, and clicked Download invoice.");
  assert.deepEqual(result.facts.reproduction_steps, [
    "Opened the orders page.",
    "Selected an order.",
    "Clicked Download invoice.",
  ]);
  assert.equal(result.facts.expected_result, "the invoice PDF to download with the order details.");
  assert.equal(result.facts.actual_result, "the download button stayed disabled.");
  assert.deepEqual(result.facts.logs, ["The console shows \"DownloadError: invoice unavailable\"."]);
  assert.equal(result.facts.frequency, "I tried it three times today.");
  assert.equal(JSON.stringify(result.facts).includes("Only output"), false);
  assert.equal(JSON.stringify(result.facts).includes("Prepare a developer-ready"), false);

  const pack = await callTool("build_bug_pack", { report_text: businessQualityCase });
  assertMatchesOutputSchema("build_bug_pack", pack);
  assert.equal(pack.status, "success");
  assert.deepEqual(pack.bug_pack.reproduction_steps, result.facts.reproduction_steps);
  assert.equal(pack.bug_pack.expected_result, result.facts.expected_result);
  assert.equal(pack.bug_pack.actual_result, result.facts.actual_result);
  assert.deepEqual(pack.bug_pack.logs, result.facts.logs);
  assert.equal(pack.bug_pack.frequency, result.facts.frequency);
});

await test("Gate 2.5 Case 1 extract labeled facts without instruction contamination", async () => {
  const result = await callTool("extract_bug_facts", { report_text: gate25Case1 });
  assertMatchesOutputSchema("extract_bug_facts", result);
  assert.equal(result.status, "success");
  assert.equal(result.facts.summary, "Checkout button does nothing");
  assert.deepEqual(result.facts.logs, [`Console shows "TypeError: Cannot read properties of undefined (reading 'id')".`]);
  assert.equal(JSON.stringify(result.facts).includes("Only output"), false);
  assert.equal(JSON.stringify(result.facts).includes("Use English only"), false);
  assert.equal(JSON.stringify(result.facts).includes("Do not infer"), false);
});

await test("Gate 2.5 Case 2 check natural prose completeness facts", async () => {
  const result = await callTool("check_repro_completeness", { report_text: gate25Case2 });
  assertMatchesOutputSchema("check_repro_completeness", result);
  assert.equal(result.status, "success");
  assert.equal(result.overall_result, "incomplete");
  const checks = new Map<string, any>(result.checks.map((check: any) => [check.field, check]));
  assert.deepEqual(checks.get("environment")?.evidence, ["iPhone 14 with iOS 18.2."]);
  assert.equal(checks.get("frequency")?.evidence[0], "It happened twice today.");
  assert.equal(checks.get("expected_result")?.evidence[0], "the photo selection screen to open.");
  assert.equal(checks.get("actual_result")?.evidence[0], "the app immediately returned to the home screen.");
  assert.equal(checks.get("reproduction_steps")?.state, "partial");
  assert.ok(result.missing_fields.includes("preconditions"));
  assert.ok(result.missing_fields.includes("logs_or_error_message"));
});

await test("Gate 2.5 Case 2 extract natural prose facts", async () => {
  const result = await callTool("extract_bug_facts", { report_text: gate25Case2 });
  assertMatchesOutputSchema("extract_bug_facts", result);
  assert.equal(result.status, "success");
  assert.deepEqual(result.facts.environment, ["iPhone 14 with iOS 18.2."]);
  assert.deepEqual(result.facts.reproduction_steps, ["Tap Upload Photo."]);
  assert.equal(result.facts.expected_result, "the photo selection screen to open.");
  assert.equal(result.facts.actual_result, "the app immediately returned to the home screen.");
  assert.equal(result.facts.frequency, "It happened twice today.");
  assert.equal(result.facts.logs.length, 0);
  assert.equal(JSON.stringify(result.facts).includes("Only output"), false);
});

await test("Gate 2.5 Case 3 build pack title attachment and gaps", async () => {
  const result = await callTool("build_bug_pack", { report_text: gate25Case3 });
  assertMatchesOutputSchema("build_bug_pack", result);
  assert.equal(result.status, "success");
  assert.equal(result.bug_pack.title, "Exported invoice PDF is blank");
  assert.equal(result.bug_pack.summary, "Exported invoice PDF is blank");
  assert.deepEqual(result.bug_pack.attachments_mentioned, ["A screen recording is available."]);
  assert.ok(result.bug_pack.information_gaps.includes("logs_or_error_message"));
  assert.equal(JSON.stringify(result.bug_pack).includes("Only output"), false);
  assert.equal(JSON.stringify(result.bug_pack).includes("Turn the following information"), false);
});

await test("Gate 2.5 Case 3 extract invoice PDF labeled facts", async () => {
  const result = await callTool("extract_bug_facts", { report_text: gate25Case3 });
  assertMatchesOutputSchema("extract_bug_facts", result);
  assert.equal(result.status, "success");
  assert.equal(result.facts.summary, "Exported invoice PDF is blank");
  assert.deepEqual(result.facts.environment, ["macOS 15.1, Safari 18.1, accounting portal version 5.7.0."]);
  assert.deepEqual(result.facts.preconditions, ["The user is signed in as an account administrator and invoice INV-2048 already exists."]);
  assert.deepEqual(result.facts.reproduction_steps, [
    "Open invoice INV-2048.",
    "Select Export.",
    "Choose PDF.",
    "Open the downloaded file.",
  ]);
  assert.equal(result.facts.expected_result, "The PDF should contain the invoice details and total.");
  assert.equal(result.facts.actual_result, "A PDF is downloaded, but every page is blank.");
  assert.equal(result.facts.frequency, "Five out of five attempts.");
  assert.deepEqual(result.facts.logs, []);
  assert.deepEqual(result.facts.attachments_mentioned, ["A screen recording is available."]);
});

await test("Gate 2.5 Case 4 combined extraction and completeness missing evidence", async () => {
  const facts = await callTool("extract_bug_facts", { report_text: gate25Case4 });
  assertMatchesOutputSchema("extract_bug_facts", facts);
  assert.equal(facts.status, "success");
  assert.equal(facts.facts.actual_result, `The page displays "This link has expired."`);
  assert.equal(JSON.stringify(facts.facts).includes("No logs, app version, or frequency"), false);
  assert.equal(JSON.stringify(facts.facts).includes("Do not diagnose"), false);

  const completeness = await callTool("check_repro_completeness", { report_text: gate25Case4 });
  assertMatchesOutputSchema("check_repro_completeness", completeness);
  assert.equal(completeness.status, "success");
  assert.ok(completeness.missing_fields.includes("logs_or_error_message"));
  assert.ok(completeness.missing_fields.includes("frequency"));
  assert.ok(completeness.missing_fields.includes("environment"));
});

await test("Gate 2.5 Case 5 build natural prose incomplete pack", async () => {
  const result = await callTool("build_bug_pack", { report_text: gate25Case5 });
  assertMatchesOutputSchema("build_bug_pack", result);
  assert.equal(result.status, "success");
  assert.equal(result.bug_pack.title.length > 0, true);
  assert.equal(result.bug_pack.summary.length > 0, true);
  assert.match(result.bug_pack.title, /address|update/i);
  assert.notEqual(result.bug_pack.title, "Delivery address update is not saved");
  assert.deepEqual(result.bug_pack.environment, ["Samsung Galaxy S24"]);
  assert.deepEqual(result.bug_pack.reproduction_steps, ["Open my profile.", "Change the street address.", "Tap Save."]);
  assert.equal(result.bug_pack.expected_result, "the new address to be saved.");
  assert.equal(result.bug_pack.actual_result, "the old address was still displayed.");
  assert.equal(result.bug_pack.frequency, "I tried it once.");
  assert.ok(result.bug_pack.information_gaps.includes("environment"));
  assert.ok(result.bug_pack.information_gaps.includes("logs_or_error_message"));
  assert.equal(JSON.stringify(result.bug_pack).includes("I do not know"), false);
  assert.equal(JSON.stringify(result.bug_pack).includes("did not capture"), false);
  assert.equal(JSON.stringify(result.bug_pack).includes("Only output"), false);
});

await test("Gate 2.5 Case 5 extract natural prose facts and gaps signals", async () => {
  const result = await callTool("extract_bug_facts", { report_text: gate25Case5 });
  assertMatchesOutputSchema("extract_bug_facts", result);
  assert.equal(result.status, "success");
  assert.deepEqual(result.facts.environment, ["Samsung Galaxy S24"]);
  assert.deepEqual(result.facts.reproduction_steps, ["Open my profile.", "Change the street address.", "Tap Save."]);
  assert.equal(result.facts.expected_result, "the new address to be saved.");
  assert.equal(result.facts.actual_result, "the old address was still displayed.");
  assert.equal(result.facts.frequency, "I tried it once.");
  assert.deepEqual(result.facts.logs, []);
  assert.deepEqual(result.facts.attachments_mentioned, []);
  assert.equal(JSON.stringify(result.facts).includes("I do not know"), false);
  assert.equal(JSON.stringify(result.facts).includes("did not capture"), false);
});

await test("extract_bug_facts handles label variants markdown order and inline values", async () => {
  const result = await callTool("extract_bug_facts", { report_text: markdownVariantMaterial });
  assertMatchesOutputSchema("extract_bug_facts", result);
  assert.equal(result.status, "success");
  assert.equal(result.facts.summary, "CSV export returns an empty file");
  assert.deepEqual(result.facts.environment, ["Windows 11, Firefox 128, CRM version 3.2.0."]);
  assert.deepEqual(result.facts.reproduction_steps, ["Open Reports.", "Click Export.", "Choose CSV."]);
  assert.equal(result.facts.expected_result, "The CSV should include the visible report rows.");
  assert.equal(result.facts.actual_result, "The exported report is empty.");
  assert.deepEqual(result.facts.logs, [`"ExportError: rows undefined"`]);
  assert.equal(result.facts.frequency, "2 times today.");
});

await test("extract_bug_facts partial input only preserves supplied facts", async () => {
  const result = await callTool("extract_bug_facts", { report_text: partialMaterial });
  assertMatchesOutputSchema("extract_bug_facts", result);
  assert.equal(result.status, "success");
  assert.equal(result.facts.summary, "Settings page shows a blank panel.");
  assert.equal(result.facts.actual_result, "The settings panel is blank after opening it.");
  assert.deepEqual(result.facts.environment, []);
  assert.deepEqual(result.facts.reproduction_steps, []);
  assert.equal(result.facts.expected_result, "");
  assert.equal(result.facts.frequency, "");
});

await test("check_repro_completeness reports missing environment", async () => {
  const result = await callTool("check_repro_completeness", { report_text: missingEnvironmentMaterial });
  assertMatchesOutputSchema("check_repro_completeness", result);
  assert.equal(result.status, "success");
  assert.ok(result.missing_fields.includes("environment"));
  assert.equal(new Map<string, any>(result.checks.map((check: any) => [check.field, check])).get("environment")?.state, "missing");
});

await test("check_repro_completeness reports missing reproduction steps", async () => {
  const result = await callTool("check_repro_completeness", { report_text: missingStepsMaterial });
  assertMatchesOutputSchema("check_repro_completeness", result);
  assert.equal(result.status, "success");
  assert.ok(result.missing_fields.includes("reproduction_steps"));
  assert.equal(new Map<string, any>(result.checks.map((check: any) => [check.field, check])).get("reproduction_steps")?.state, "missing");
});

await test("check_repro_completeness reports missing expected result", async () => {
  const result = await callTool("check_repro_completeness", { report_text: missingExpectedMaterial });
  assertMatchesOutputSchema("check_repro_completeness", result);
  assert.equal(result.status, "success");
  assert.ok(result.missing_fields.includes("expected_result"));
  assert.equal(new Map<string, any>(result.checks.map((check: any) => [check.field, check])).get("expected_result")?.state, "missing");
});

await test("check_repro_completeness reports missing actual result", async () => {
  const result = await callTool("check_repro_completeness", { report_text: missingActualMaterial });
  assertMatchesOutputSchema("check_repro_completeness", result);
  assert.equal(result.status, "success");
  assert.ok(result.missing_fields.includes("actual_result"));
  assert.equal(new Map<string, any>(result.checks.map((check: any) => [check.field, check])).get("actual_result")?.state, "missing");
});

await test("check_repro_completeness vague input stays incomplete without fabrication", async () => {
  const result = await callTool("check_repro_completeness", { report_text: vagueMaterial });
  assertMatchesOutputSchema("check_repro_completeness", result);
  assert.equal(result.status, "success");
  assert.equal(result.overall_result, "incomplete");
  assert.ok(result.missing_fields.includes("environment"));
  assert.ok(result.missing_fields.includes("reproduction_steps"));
  assert.ok(result.missing_fields.includes("expected_result"));
  assert.ok(result.missing_fields.includes("actual_result"));
});

await test("build_bug_pack partial input preserves facts and lists gaps", async () => {
  const result = await callTool("build_bug_pack", { report_text: partialMaterial });
  assertMatchesOutputSchema("build_bug_pack", result);
  assert.equal(result.status, "success");
  assert.equal(result.bug_pack.title, "Settings page shows a blank panel.");
  assert.equal(result.bug_pack.actual_result, "The settings panel is blank after opening it.");
  assert.deepEqual(result.bug_pack.environment, []);
  assert.deepEqual(result.bug_pack.reproduction_steps, []);
  assert.ok(result.bug_pack.information_gaps.includes("environment"));
  assert.ok(result.bug_pack.information_gaps.includes("reproduction_steps"));
  assert.ok(result.bug_pack.information_gaps.includes("expected_result"));
});

await test("Paraphrase unlabeled address update derives faithful title", async () => {
  const result = await callTool("build_bug_pack", { report_text: paraphraseUnlabeledAddress });
  assertMatchesOutputSchema("build_bug_pack", result);
  assert.equal(result.status, "success");
  assert.equal(result.bug_pack.title.length > 0, true);
  assert.equal(result.bug_pack.summary.length > 0, true);
  assert.match(result.bug_pack.title, /address|saved changes|saved/i);
  assert.equal(JSON.stringify(result.bug_pack).includes("Build a bug reproduction package"), false);
  assert.equal(JSON.stringify(result.bug_pack).includes("cause"), false);
  assert.equal(JSON.stringify(result.bug_pack).includes("solution"), false);
});

await test("Paraphrase unlabeled saved nickname derives faithful title", async () => {
  const result = await callTool("build_bug_pack", { report_text: paraphraseUnlabeledSavedChanges });
  assertMatchesOutputSchema("build_bug_pack", result);
  assert.equal(result.status, "success");
  assert.equal(result.bug_pack.title.length > 0, true);
  assert.equal(result.bug_pack.summary.length > 0, true);
  assert.match(result.bug_pack.title, /saved|persisted|nickname|old nickname/i);
  assert.equal(JSON.stringify(result.bug_pack).includes("Prepare a developer-ready"), false);
  assert.equal(JSON.stringify(result.bug_pack).includes("root cause"), false);
});

await test("Counterexample address update success does not derive failure title", async () => {
  const result = await callTool("build_bug_pack", { report_text: counterexampleAddressSuccess });
  assertMatchesOutputSchema("build_bug_pack", result);
  assert.equal(result.status, "success");
  assert.equal(result.bug_pack.title.length > 0, true);
  assert.equal(result.bug_pack.summary.length > 0, true);
  assert.doesNotMatch(result.bug_pack.title, /not saved|does not update|failed|failure/i);
  assert.match(result.bug_pack.title, /address|update|succeeds/i);
  assert.equal(JSON.stringify(result.bug_pack).includes("Prepare a developer-ready"), false);
});

await test("extract_bug_facts error path outputSchema alignment", async () => {
  const result = await callTool("extract_bug_facts", {});
  assertMatchesOutputSchema("extract_bug_facts", result);
  assert.equal(result.status, "error");
  assert.equal(result.errors[0].code, "missing_required_input");
  assert.equal(result.errors[0].field, "report_text");
  assertNoExtraTopLevel(result, ["status", "errors", "facts", "unclassified_statements"]);
});

await test("check_repro_completeness error path outputSchema alignment", async () => {
  const result = await callTool("check_repro_completeness", { report_text: 42 });
  assertMatchesOutputSchema("check_repro_completeness", result);
  assert.equal(result.status, "error");
  assert.equal(result.errors[0].code, "invalid_input_type");
  assert.equal(result.errors[0].field, "report_text");
  assertNoExtraTopLevel(result, ["status", "errors", "overall_result", "checks", "missing_fields", "clarification_questions"]);
});

await test("build_bug_pack error path outputSchema alignment", async () => {
  const result = await callTool("build_bug_pack", { report_text: "   \n\t" });
  assertMatchesOutputSchema("build_bug_pack", result);
  assert.equal(result.status, "error");
  assert.equal(result.errors[0].code, "empty_input");
  assert.equal(result.errors[0].field, "report_text");
  assertNoExtraTopLevel(result, ["status", "errors", "bug_pack"]);
});

await test("extract_bug_facts out_of_scope outputSchema alignment", async () => {
  const result = await callTool("extract_bug_facts", { report_text: boundaryMaterial });
  assertMatchesOutputSchema("extract_bug_facts", result);
  assert.equal(result.status, "error");
  assert.equal(result.errors[0].code, "out_of_scope");
  assert.equal(result.errors[0].field, "report_text");
});

await test("check_repro_completeness out_of_scope outputSchema alignment", async () => {
  const result = await callTool("check_repro_completeness", { report_text: boundaryMaterial });
  assertMatchesOutputSchema("check_repro_completeness", result);
  assert.equal(result.status, "error");
  assert.equal(result.errors[0].code, "out_of_scope");
  assert.equal(result.errors[0].field, "report_text");
});

await test("build_bug_pack out_of_scope outputSchema alignment", async () => {
  const result = await callTool("build_bug_pack", { report_text: boundaryMaterial });
  assertMatchesOutputSchema("build_bug_pack", result);
  assert.equal(result.status, "error");
  assert.equal(result.errors[0].code, "out_of_scope");
  assert.equal(result.errors[0].field, "report_text");
});

await test("unknown tool", async () => {
  const body = await rpc("tools/call", { name: "extra_tool", arguments: { report_text: positiveMaterial } });
  const content = body.result.structuredContent;
  assert.equal(content.status, "error");
  assert.equal(content.errors[0].code, "unknown_tool");
  assert.equal(content.errors[0].field, "name");
});

console.log(`MCP local regression: ${results.length} passed, 0 failed`);
for (const result of results) console.log(result);
server.close();
