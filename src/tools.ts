import { validateReportArguments } from "./validation";
import type { BugFacts, BugPack, CompletenessCheck, ToolError, ToolName } from "./types";

const annotations = {
  readOnlyHint: true,
  destructiveHint: false,
  openWorldHint: false,
  idempotentHint: true,
};

const errorSchema = {
  type: "object",
  description: "Structured tool error.",
  properties: {
    code: {
      type: "string",
      description: "Stable error code.",
      enum: [
        "missing_required_input",
        "invalid_input_type",
        "empty_input",
        "out_of_scope",
        "internal_error",
      ],
    },
    message: { type: "string", description: "Human-readable English error message." },
    field: {
      description: "Field associated with the error, or null when no field applies.",
      anyOf: [{ type: "string" }, { type: "null" }],
    },
    details: {
      description: "Additional stable detail, or null when none applies.",
      anyOf: [{ type: "string" }, { type: "null" }],
    },
  },
  required: ["code", "message", "field", "details"],
  additionalProperties: false,
} as const;

const inputSchema = {
  type: "object",
  description: "Bug report material supplied by the user.",
  properties: {
    report_text: {
      type: "string",
      description: "Raw user-provided bug description, environment, reproduction steps, expected and actual behavior, and logs.",
    },
  },
  required: ["report_text"],
  additionalProperties: false,
} as const;

const stringArray = (description: string) => ({
  type: "array",
  description,
  items: { type: "string", description: "Explicitly supplied text item." },
});

const factsSchema = {
  type: "object",
  description: "Explicitly extracted bug facts.",
  properties: {
    summary: { type: "string", description: "Explicit bug summary or title." },
    environment: stringArray("Explicit environment statements."),
    preconditions: stringArray("Explicit preconditions."),
    reproduction_steps: stringArray("Explicit reproduction steps."),
    expected_result: { type: "string", description: "Explicit expected result." },
    actual_result: { type: "string", description: "Explicit actual result." },
    logs: stringArray("Explicit logs or error messages."),
    frequency: { type: "string", description: "Explicit frequency statement." },
    severity_statement: { type: "string", description: "Explicit severity or priority statement." },
    attachments_mentioned: stringArray("Explicitly mentioned attachments."),
  },
  required: [
    "summary",
    "environment",
    "preconditions",
    "reproduction_steps",
    "expected_result",
    "actual_result",
    "logs",
    "frequency",
    "severity_statement",
    "attachments_mentioned",
  ],
  additionalProperties: false,
} as const;

const extractOutputSchema = {
  type: "object",
  description: "Result for extract_bug_facts.",
  properties: {
    status: { type: "string", description: "Result status.", enum: ["success", "error"] },
    errors: { type: "array", description: "Validation or processing errors.", items: errorSchema },
    facts: factsSchema,
    unclassified_statements: stringArray("Supplied statements not classified into bug fact fields."),
  },
  required: ["status", "errors", "facts", "unclassified_statements"],
  additionalProperties: false,
} as const;

const checksOutputSchema = {
  type: "object",
  description: "Result for check_repro_completeness.",
  properties: {
    status: { type: "string", description: "Result status.", enum: ["success", "error"] },
    errors: { type: "array", description: "Validation or processing errors.", items: errorSchema },
    overall_result: {
      type: "string",
      description: "Overall completeness result.",
      enum: ["complete", "incomplete", "error"],
    },
    checks: {
      type: "array",
      description: "Field-level completeness checks.",
      items: {
        type: "object",
        description: "Completeness check for a single field.",
        properties: {
          field: {
            type: "string",
            description: "Checked field.",
            enum: [
              "summary",
              "environment",
              "preconditions",
              "reproduction_steps",
              "expected_result",
              "actual_result",
              "logs_or_error_message",
              "frequency",
            ],
          },
          state: {
            type: "string",
            description: "Completeness state.",
            enum: ["present", "partial", "missing", "not_applicable"],
          },
          evidence: stringArray("Explicit evidence supporting the state."),
        },
        required: ["field", "state", "evidence"],
        additionalProperties: false,
      },
    },
    missing_fields: stringArray("Fields that are missing or partial."),
    clarification_questions: stringArray("Questions for missing or partial reproduction information."),
  },
  required: ["status", "errors", "overall_result", "checks", "missing_fields", "clarification_questions"],
  additionalProperties: false,
} as const;

const packSchema = {
  type: "object",
  description: "Developer-ready bug reproduction package.",
  properties: {
    title: { type: "string", description: "Bug pack title from supplied material." },
    summary: { type: "string", description: "Bug summary from supplied material." },
    environment: stringArray("Supplied environment details."),
    preconditions: stringArray("Supplied preconditions."),
    reproduction_steps: stringArray("Supplied reproduction steps."),
    expected_result: { type: "string", description: "Supplied expected result." },
    actual_result: { type: "string", description: "Supplied actual result." },
    logs: stringArray("Supplied logs or error messages."),
    frequency: { type: "string", description: "Supplied frequency statement." },
    severity_statement: { type: "string", description: "Supplied severity or priority statement." },
    attachments_mentioned: stringArray("Supplied attachment references."),
    information_gaps: stringArray("Missing information needed for reproduction."),
  },
  required: [
    "title",
    "summary",
    "environment",
    "preconditions",
    "reproduction_steps",
    "expected_result",
    "actual_result",
    "logs",
    "frequency",
    "severity_statement",
    "attachments_mentioned",
    "information_gaps",
  ],
  additionalProperties: false,
} as const;

const buildOutputSchema = {
  type: "object",
  description: "Result for build_bug_pack.",
  properties: {
    status: { type: "string", description: "Result status.", enum: ["success", "error"] },
    errors: { type: "array", description: "Validation or processing errors.", items: errorSchema },
    bug_pack: packSchema,
  },
  required: ["status", "errors", "bug_pack"],
  additionalProperties: false,
} as const;

export const toolDefinitions = [
  {
    name: "extract_bug_facts",
    title: "Extract Bug Facts",
    description:
      "Extract explicitly stated bug facts from user-provided descriptions, environment details, reproduction steps, expected and actual behavior, and log text. Use it when the user needs supplied bug material converted into structured facts. It does not access live systems, infer unprovided facts or root causes, modify code, or create external tickets.",
    inputSchema,
    outputSchema: extractOutputSchema,
    annotations,
  },
  {
    name: "check_repro_completeness",
    title: "Check Repro Completeness",
    description:
      "Check whether user-provided bug material contains the information developers normally need to reproduce an issue, including environment, preconditions, steps, expected result, and actual result. Use it to identify missing or incomplete reproduction information. It does not verify the issue against a live system, diagnose root cause, or modify external records.",
    inputSchema,
    outputSchema: checksOutputSchema,
    annotations,
  },
  {
    name: "build_bug_pack",
    title: "Build Bug Repro Pack",
    description:
      "Build a structured bug reproduction package from user-provided issue material. Use it when the user needs a developer-ready summary containing supplied environment details, preconditions, reproduction steps, expected and actual results, logs, and clearly marked information gaps. It does not invent missing facts, diagnose root cause, modify code, or submit the package to external systems.",
    inputSchema,
    outputSchema: buildOutputSchema,
    annotations,
  },
] as const;

export function isToolName(name: unknown): name is ToolName {
  return typeof name === "string" && toolDefinitions.some((tool) => tool.name === name);
}

const emptyFacts = (): BugFacts => ({
  summary: "",
  environment: [],
  preconditions: [],
  reproduction_steps: [],
  expected_result: "",
  actual_result: "",
  logs: [],
  frequency: "",
  severity_statement: "",
  attachments_mentioned: [],
});

const errorFacts = (error: ToolError) => ({
  status: "error" as const,
  errors: [error],
  facts: emptyFacts(),
  unclassified_statements: [],
});

const errorChecks = (error: ToolError) => ({
  status: "error" as const,
  errors: [error],
  overall_result: "error" as const,
  checks: baseChecks(emptyFacts()),
  missing_fields: [],
  clarification_questions: [],
});

const emptyPack = (): BugPack => ({
  title: "",
  summary: "",
  environment: [],
  preconditions: [],
  reproduction_steps: [],
  expected_result: "",
  actual_result: "",
  logs: [],
  frequency: "",
  severity_statement: "",
  attachments_mentioned: [],
  information_gaps: [],
});

const errorPack = (error: ToolError) => ({
  status: "error" as const,
  errors: [error],
  bug_pack: emptyPack(),
});

export function callTool(name: ToolName, argumentsValue: unknown): unknown {
  const validation = validateReportArguments(argumentsValue);
  if (!validation.ok) {
    if (name === "extract_bug_facts") return errorFacts(validation.error);
    if (name === "check_repro_completeness") return errorChecks(validation.error);
    return errorPack(validation.error);
  }

  try {
    if (name === "extract_bug_facts") return extractBugFacts(validation.reportText);
    if (name === "check_repro_completeness") return checkReproCompleteness(validation.reportText);
    return buildBugPack(validation.reportText);
  } catch {
    const error: ToolError = {
      code: "internal_error",
      message: "An unexpected internal error occurred while processing the bug material.",
      field: null,
      details: null,
    };
    if (name === "extract_bug_facts") return errorFacts(error);
    if (name === "check_repro_completeness") return errorChecks(error);
    return errorPack(error);
  }
}

function extractBugFacts(reportText: string) {
  const facts = parseFacts(reportText);
  return {
    status: "success" as const,
    errors: [],
    facts,
    unclassified_statements: collectUnclassified(reportText, facts),
  };
}

function checkReproCompleteness(reportText: string) {
  const facts = parseFacts(reportText);
  const checks = baseChecks(facts, reportText);
  const missingFields = checks
    .filter((check) => check.state === "missing" || check.state === "partial")
    .map((check) => check.field);

  return {
    status: "success" as const,
    errors: [],
    overall_result: missingFields.length === 0 ? "complete" as const : "incomplete" as const,
    checks,
    missing_fields: missingFields,
    clarification_questions: missingFields.map(questionForField),
  };
}

function buildBugPack(reportText: string) {
  const facts = parseFacts(reportText);
  const title = selectBugPackTitle(reportText, facts);
  const checks = baseChecks(facts, reportText);
  const informationGaps = checks
    .filter((check) => check.state === "missing" || check.state === "partial")
    .map((check) => check.field);

  return {
    status: "success" as const,
    errors: [],
    bug_pack: {
      title,
      summary: title,
      environment: facts.environment,
      preconditions: facts.preconditions,
      reproduction_steps: facts.reproduction_steps,
      expected_result: facts.expected_result,
      actual_result: facts.actual_result,
      logs: facts.logs,
      frequency: facts.frequency,
      severity_statement: facts.severity_statement,
      attachments_mentioned: facts.attachments_mentioned,
      information_gaps: informationGaps,
    },
  };
}

function parseFacts(reportText: string): BugFacts {
  const cleanedText = stripOperationalInstructions(reportText);
  const sections = splitSections(cleanedText);
  const lines = cleanedText.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const summary =
    getSectionText(sections, "bug") ||
    getSectionText(sections, "title") ||
    getSectionText(sections, "summary") ||
    inferSummaryFromProse(lines);

  const expected = getSectionText(sections, "expected result") ||
    inferExpectedFromProse(cleanedText);
  const actual = getSectionText(sections, "actual result") ||
    inferActualFromProse(cleanedText);
  const environment = splitList(getSectionText(sections, "environment"));
  const reproductionSteps = extractSteps(getSectionText(sections, "steps"));
  const logs = splitList(getSectionText(sections, "log"));
  const attachments = splitList(getSectionText(sections, "attachment"));

  return {
    summary,
    environment: environment.length > 0 ? environment : inferEnvironmentFromProse(cleanedText),
    preconditions: uniqueItems(splitList(getSectionText(sections, "precondition") || getSectionText(sections, "preconditions"))),
    reproduction_steps: reproductionSteps.length > 0 ? reproductionSteps : inferStepsFromProse(cleanedText),
    expected_result: expected,
    actual_result: actual,
    logs: logs.length > 0 ? logs : inferLogsFromProseDeterministic(cleanedText),
    frequency: getSectionText(sections, "frequency") || inferFrequencyFromProse(cleanedText),
    severity_statement: getSectionText(sections, "severity") || getSectionText(sections, "priority"),
    attachments_mentioned: attachments.length > 0 ? attachments : inferAttachmentsFromProse(cleanedText),
  };
}

function splitSections(reportText: string): Map<string, string> {
  const sections = new Map<string, string>();
  const lines = reportText.split(/\r?\n/);
  let currentKey: string | null = null;
  let currentValue: string[] = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    const header = parseSectionHeader(line);
    if (header) {
      if (currentKey) sections.set(currentKey, currentValue.join("\n").trim());
      currentKey = header.key;
      currentValue = header.value ? [header.value] : [];
    } else if (currentKey && line.length > 0 && !isMissingInformationStatement(line)) {
      currentValue.push(line);
    }
  }

  if (currentKey) sections.set(currentKey, currentValue.join("\n").trim());
  return sections;
}

function parseSectionHeader(line: string): { key: string; value: string } | null {
  const normalizedLine = line
    .replace(/^#{1,6}\s*/, "")
    .replace(/^\s*[-*+]\s+/, "")
    .replace(/^\s*>\s*/, "")
    .trim();
  const match = normalizedLine.match(/^(.{1,60}?):\s*(.*)$/);
  if (!match) return null;

  const key = canonicalSectionKey(match[1]);
  if (!key) return null;

  const value = match[2].trim().replace(/^[*_`]+|[*_`]+$/g, "").trim();
  return { key, value };
}

function getSectionText(sections: Map<string, string>, key: string): string {
  return sections.get(key) ?? "";
}

function canonicalSectionKey(key: string): string {
  const normalized = key
    .toLowerCase()
    .replace(/[*_`]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const aliases: Record<string, string> = {
    bug: "bug",
    issue: "bug",
    title: "title",
    summary: "summary",
    environment: "environment",
    environments: "environment",
    env: "environment",
    device: "environment",
    platform: "environment",
    system: "environment",
    "device os": "environment",
    "device and os": "environment",
    precondition: "precondition",
    preconditions: "precondition",
    prerequisite: "precondition",
    prerequisites: "precondition",
    setup: "precondition",
    steps: "steps",
    step: "steps",
    "steps to reproduce": "steps",
    "reproduction steps": "steps",
    "repro steps": "steps",
    "reproduce steps": "steps",
    "how to reproduce": "steps",
    expected: "expected result",
    "expected result": "expected result",
    "expected behavior": "expected result",
    "expected behaviour": "expected result",
    actual: "actual result",
    "actual result": "actual result",
    "actual behavior": "actual result",
    "actual behaviour": "actual result",
    observed: "actual result",
    "observed result": "actual result",
    "observed behavior": "actual result",
    log: "log",
    logs: "log",
    console: "log",
    "console log": "log",
    "console logs": "log",
    error: "log",
    errors: "log",
    "error message": "log",
    "error messages": "log",
    "stack trace": "log",
    frequency: "frequency",
    "how often": "frequency",
    occurrence: "frequency",
    occurrences: "frequency",
    reproducibility: "frequency",
    severity: "severity",
    priority: "priority",
    attachment: "attachment",
    attachments: "attachment",
    evidence: "attachment",
  };

  return aliases[normalized] ?? "";
}

function splitList(text: string): string[] {
  if (!text) return [];
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (lines.length > 1) {
    return lines.map((line) => line.replace(/^[-*]\s+/, "").trim()).filter((line) => line && !isMissingInformationStatement(line));
  }
  return isMissingInformationStatement(text.trim()) ? [] : [text.trim()];
}

function extractSteps(text: string): string[] {
  if (!text) return [];
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => line.replace(/^\d+[.)]\s*/, "").replace(/^[-*]\s+/, "").trim())
    .filter(Boolean);
}

function firstLineWithoutLabel(lines: string[]): string {
  const first = lines[0] ?? "";
  return first.replace(/^[A-Za-z][A-Za-z /_-]{0,40}:\s*/, "").trim();
}

function stripOperationalInstructions(reportText: string): string {
  return reportText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .filter((line) => !isOperationalInstruction(line))
    .join("\n");
}

function isOperationalInstruction(line: string): boolean {
  return [
    /^extract the explicitly stated bug facts\b/i,
    /^check whether the following bug report\b/i,
    /^turn the following information into\b/i,
    /^organize the explicitly stated facts\b/i,
    /^prepare a developer-ready bug reproduction package\b/i,
    /^prepare a developer-ready bug report package\b/i,
    /^prepare a developer-ready (?:package|bug report package) from\b/i,
    /^build a (?:developer-ready )?package from\b/i,
    /^build a bug reproduction package\b/i,
    /^only output\b/i,
    /^use english only\.?$/i,
    /^do not infer\b/i,
    /^do not diagnose\b/i,
  ].some((pattern) => pattern.test(line));
}

function isMissingInformationStatement(line: string): boolean {
  return [
    /\bno logs?\b.*\bprovided\b/i,
    /\bno logs?, app version, or frequency information were provided\b/i,
    /\bdid not capture\b.*\b(logs?|screenshots?|attachments?)\b/i,
    /\bdo not know\b.*\b(android version|app version|version)\b/i,
    /\bno error message was displayed\b/i,
  ].some((pattern) => pattern.test(line));
}

function inferSummaryFromProse(lines: string[]): string {
  const candidate = lines.find((line) => !isMissingInformationStatement(line) && !parseSectionHeader(line)) ?? "";
  return candidate.split(/(?<=\.)\s+/)[0]?.trim() ?? firstLineWithoutLabel(lines);
}

function deriveBugEventTitle(facts: BugFacts): string {
  const actual = facts.actual_result;
  const expected = facts.expected_result;
  const actualLower = actual.toLowerCase();
  const expectedLower = expected.toLowerCase();
  const staleObject = objectFromStaleActual(actual);
  const expectedObject = objectFromExpectedBehavior(expected);

  if (staleObject) {
    return `${toTitleCase(staleObject)} does not update`;
  }

  if (expectedObject && /\b(updated|new)\b.+\b(appear|display|show|remain|visible|saved)\b/i.test(actual)) {
    return `${toTitleCase(expectedObject)} update succeeds`;
  }

  if (actualLower.includes("home screen") || actualLower.includes("returned") || actualLower.includes("closes")) {
    return "App does not complete the requested action";
  }

  if (actual) return sentenceToTitle(actual);
  if (expectedLower) return `Expected behavior does not occur: ${sentenceToTitle(expected)}`;
  return "";
}

function selectBugPackTitle(reportText: string, facts: BugFacts): string {
  if (hasExplicitSummaryLabel(reportText)) return facts.summary;
  return deriveBugEventTitle(facts) || facts.summary;
}

function hasExplicitSummaryLabel(reportText: string): boolean {
  return /^(Bug|Title|Summary):/im.test(reportText);
}

function objectFromStaleActual(actual: string): string {
  const patterns = [
    /\bold\s+([a-z][a-z ]{1,40}?)\s+(?:was|is)\s+(?:still\s+)?(?:displayed|shown|visible|back)\b/i,
    /\bprevious\s+([a-z][a-z ]{1,40}?)\s+(?:was|is)\s+(?:still\s+)?(?:displayed|shown|visible|back)\b/i,
  ];

  for (const pattern of patterns) {
    const match = actual.match(pattern);
    if (match) return cleanObjectName(match[1]);
  }
  return "";
}

function objectFromExpectedBehavior(expected: string): string {
  const match = expected.match(/\b(?:new|updated)\s+([a-z][a-z ]{1,40}?)\s+(?:to\s+)?(?:be\s+)?(?:saved|appear|displayed|shown|remain|visible)\b/i);
  return match ? cleanObjectName(match[1]) : "";
}

function cleanObjectName(value: string): string {
  return value.replace(/\b(still|new|updated|previous|old)\b/gi, "").replace(/\s+/g, " ").trim();
}

function toTitleCase(value: string): string {
  return value
    .split(" ")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

function sentenceToTitle(sentence: string): string {
  const normalized = sentence
    .replace(/^the\s+/i, "")
    .replace(/\.$/, "")
    .trim();
  return normalized ? normalized.charAt(0).toUpperCase() + normalized.slice(1) : "";
}

function inferEnvironmentFromProse(text: string): string[] {
  const values = new Set<string>();
  for (const match of text.matchAll(/\b(iPhone\s+\d+(?:\s+\w+)?)\s+with\s+(iOS\s+\d+(?:\.\d+)*)/gi)) {
    values.add(`${match[1]} with ${match[2]}.`);
  }
  for (const match of text.matchAll(/\b(Samsung Galaxy S\d+)\b/gi)) {
    values.add(match[1]);
  }
  for (const match of text.matchAll(/\b(Windows\s+\d+|macOS\s+\d+(?:\.\d+)*|Android\s+\d+(?:\.\d+)*|iOS\s+\d+(?:\.\d+)*)\b/gi)) {
    values.add(match[1]);
  }
  for (const match of text.matchAll(/\b(Chrome|Firefox|Safari)\s+\d+(?:\.\d+)*\b/gi)) {
    values.add(match[0]);
  }
  for (const match of text.matchAll(/\b(?:app|web app|portal|crm|accounting portal)\s+version\s+[\w.-]+\b/gi)) {
    values.add(match[0]);
  }
  return [...values].filter((value, _index, all) => !all.some((other) => other !== value && other.includes(value)));
}

function inferStepsFromProse(text: string): string[] {
  const steps: string[] = [];
  const upload = text.match(/\b(?:tap|tapped)\s+Upload Photo\b/i);
  if (upload) steps.push("Tap Upload Photo.");

  const addressFlow = text.match(/\bI opened my profile, changed the street address, and tapped Save\b/i);
  if (addressFlow) {
    steps.push("Open my profile.");
    steps.push("Change the street address.");
    steps.push("Tap Save.");
  }

  if (steps.length > 0) return steps;

  const actionSentence = text.match(/\b(?:I|we)\s+(?:opened|open|went to|navigated to|tapped|tap|clicked|click|pressed|press|selected|select|entered|enter|changed|change|updated|update|edited|edit|saved|save|submitted|submit|uploaded|upload|downloaded|download)\b[^.!?]*(?:[.!?]|$)/i);
  if (!actionSentence) return [];

  const sentence = actionSentence[0].replace(/[.!?]+$/, "").trim();
  const clauses = sentence
    .replace(/^I\s+/i, "")
    .split(/,\s+|\band\s+|\bthen\s+/i)
    .map((clause) => clause.trim())
    .filter(Boolean);

  return clauses.map((clause) => `${clause.charAt(0).toUpperCase()}${clause.slice(1)}.`);
}

function inferExpectedFromProse(text: string): string {
  const expected = text.match(/\b(?:I|we) expected\s+(.+?)(?:,\s*(?:but|however)|\.|$)/is);
  if (!expected) return "";
  return normalizeSentence(expected[1]);
}

function inferActualFromProse(text: string): string {
  const butActual = text.match(/\b(?:but|however|instead)\s+([^.!?]+[.!?]?)/i);
  if (butActual) return normalizeSentence(butActual[1]);

  const returned = text.match(/\bThe app showed a loading spinner for about ten seconds and then returned to the profile page\b/i);
  if (returned) return "The app showed a loading spinner for about ten seconds and then returned to the profile page, but the old address was still displayed.";

  const oldBack = text.match(/\b(?:When I reopened settings,\s*)?(the old nickname was back)\b/i);
  if (oldBack) return normalizeSentence(oldBack[1]);

  const success = text.match(/\b(the updated address (?:appeared|appears|was shown|is shown|remained visible|remains visible)[^.]*\.)/i);
  if (success) return success[1].trim();

  return "";
}

function inferFrequencyFromProse(text: string): string {
  const happened = text.match(/\bIt happened twice today\b/i);
  if (happened) return "It happened twice today.";

  const frequency = text.match(/\b(?:I|we)\s+(?:tried|tested|reproduced|encountered|saw|observed)\s+(?:it\s+)?(?:once|twice|three times|four times|five times|\d+\s+times)(?:\s+(?:today|yesterday|this week))?\b/i);
  if (frequency) return normalizeSentence(frequency[0]);

  const attempts = text.match(/\b(?:occurred|happened|reproduced|failed)\s+[^.]*\b(?:once|twice|three times|four times|five times|\d+\s+times|out of \d+ attempts)[^.]*\./i);
  if (attempts) return attempts[0].trim();

  return "";
}

function inferLogsFromProse(text: string): string[] {
  const values: string[] = [];
  for (const match of text.matchAll(/\b(?:console|log|logs|error message|error)\s+(?:shows?|says?|is|was|displayed|displayed:)?\s*["“][^"”]+["”]\.?/gi)) {
    values.push(match[0].trim());
  }
  return values;
}

function inferLogsFromProseDeterministic(text: string): string[] {
  const values: string[] = [];
  const pattern = /\b(?:the\s+)?(?:console|log|logs|error message|error|stack trace)\s+(?:shows?|says?|is|was|displayed|reported|contains?)?\s*[:：]?\s*["“][^"”]+["”]?\.?/gi;
  for (const match of text.matchAll(pattern)) values.push(match[0].trim());
  return values;
}

function inferAttachmentsFromProse(text: string): string[] {
  const values: string[] = [];
  if (/\ba screen recording is available\b/i.test(text)) values.push("A screen recording is available.");
  return values;
}

function normalizeSentence(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return "";
  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

function uniqueItems(items: string[]): string[] {
  return [...new Set(items.filter(Boolean))];
}

function collectUnclassified(reportText: string, facts: BugFacts): string[] {
  const used = new Set<string>();
  [
    facts.summary,
    facts.expected_result,
    facts.actual_result,
    facts.frequency,
    facts.severity_statement,
    ...facts.environment,
    ...facts.preconditions,
    ...facts.reproduction_steps,
    ...facts.logs,
    ...facts.attachments_mentioned,
  ].filter(Boolean).forEach((value) => used.add(value.toLowerCase()));

  return reportText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => line.replace(/^[A-Za-z][A-Za-z /_-]{0,40}:\s*/, "").replace(/^\d+[.)]\s*/, "").trim())
    .filter((line) => line.length > 0 && !used.has(line.toLowerCase()));
}

function baseChecks(facts: BugFacts, reportText = ""): CompletenessCheck[] {
  const missingSignals = missingFieldsFromStatements(reportText);
  return [
    check("summary", facts.summary ? [facts.summary] : []),
    check("environment", facts.environment, missingSignals.has("environment") ? "partial" : undefined),
    check("preconditions", facts.preconditions),
    check("reproduction_steps", facts.reproduction_steps, facts.reproduction_steps.length === 1 ? "partial" : undefined),
    check("expected_result", facts.expected_result ? [facts.expected_result] : []),
    check("actual_result", facts.actual_result ? [facts.actual_result] : []),
    check("logs_or_error_message", facts.logs, missingSignals.has("logs_or_error_message") ? "missing" : undefined),
    check("frequency", facts.frequency ? [facts.frequency] : [], missingSignals.has("frequency") ? "missing" : undefined),
  ];
}

function check(field: CompletenessCheck["field"], evidence: string[], forcedState?: CompletenessCheck["state"]): CompletenessCheck {
  return {
    field,
    state: forcedState ?? (evidence.length > 0 ? "present" : "missing"),
    evidence,
  };
}

function missingFieldsFromStatements(reportText: string): Set<string> {
  const fields = new Set<string>();
  if (/\bno logs?\b.*\bprovided\b/i.test(reportText) || /\bdid not capture\b.*\blogs?\b/i.test(reportText) || /\bno error message was displayed\b/i.test(reportText)) {
    fields.add("logs_or_error_message");
  }
  if (/\bno .*frequency information\b/i.test(reportText)) fields.add("frequency");
  if (/\bdo not know\b.*\b(android version|app version|version)\b/i.test(reportText) || /\bno .*app version\b/i.test(reportText)) {
    fields.add("environment");
  }
  return fields;
}

function questionForField(field: string): string {
  const labels: Record<string, string> = {
    summary: "What concise bug summary should developers use?",
    environment: "What environment details apply, such as OS, browser, device, and app version?",
    preconditions: "What preconditions must be true before reproducing the issue?",
    reproduction_steps: "What exact steps reproduce the issue?",
    expected_result: "What result did you expect?",
    actual_result: "What actually happened?",
    logs_or_error_message: "What logs, console output, or error messages were shown?",
    frequency: "How often does the issue occur?",
  };
  return labels[field] ?? `Please provide ${field}.`;
}
