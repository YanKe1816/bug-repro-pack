export type ToolName =
  | "extract_bug_facts"
  | "check_repro_completeness"
  | "build_bug_pack";

export type ToolErrorCode =
  | "missing_required_input"
  | "invalid_input_type"
  | "empty_input"
  | "out_of_scope"
  | "internal_error";

export interface ToolError {
  code: ToolErrorCode;
  message: string;
  field: string | null;
  details: string | null;
}

export interface ValidationOk {
  ok: true;
  reportText: string;
}

export interface ValidationError {
  ok: false;
  error: ToolError;
}

export type ValidationResult = ValidationOk | ValidationError;

export interface BugFacts {
  summary: string;
  environment: string[];
  preconditions: string[];
  reproduction_steps: string[];
  expected_result: string;
  actual_result: string;
  logs: string[];
  frequency: string;
  severity_statement: string;
  attachments_mentioned: string[];
}

export interface CompletenessCheck {
  field: string;
  state: "present" | "partial" | "missing" | "not_applicable";
  evidence: string[];
}

export interface BugPack {
  title: string;
  summary: string;
  environment: string[];
  preconditions: string[];
  reproduction_steps: string[];
  expected_result: string;
  actual_result: string;
  logs: string[];
  frequency: string;
  severity_statement: string;
  attachments_mentioned: string[];
  information_gaps: string[];
}
