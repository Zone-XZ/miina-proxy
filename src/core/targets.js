import { tokenize } from "../lib/shell.js";

const BLOCKED = new Set(["curl", "wget", "aws", "gcloud", "terraform"]);
const SUPPORTED = new Set([
  "git",
  "rg",
  "grep",
  "ls",
  "find",
  "cat",
  "head",
  "tail",
  "npm",
  "cargo"
]);

export function classifyCommand(command) {
  const tokens = tokenize(command);
  const executable = tokens[0] || "";
  const subcommand = tokens[1] || "";

  if (!executable || BLOCKED.has(executable)) {
    return { supported: false, executable, subcommand, reason: "blocked" };
  }

  if (!SUPPORTED.has(executable)) {
    return { supported: false, executable, subcommand, reason: "unsupported" };
  }

  if (executable === "git" && !["status", "diff", "log"].includes(subcommand)) {
    return { supported: false, executable, subcommand, reason: "unsupported" };
  }

  if ((executable === "npm" || executable === "cargo") && subcommand !== "test") {
    return { supported: false, executable, subcommand, reason: "unsupported" };
  }

  return { supported: true, executable, subcommand, reason: "supported" };
}

export function formatKey(command) {
  const kind = classifyCommand(command);
  if (!kind.supported) {
    return "generic";
  }
  if (kind.executable === "rg" || kind.executable === "grep") {
    return kind.executable;
  }
  if (kind.executable === "ls" || kind.executable === "find") {
    return kind.executable;
  }
  if (kind.executable === "cat" || kind.executable === "head" || kind.executable === "tail") {
    return kind.executable;
  }
  return kind.subcommand ? `${kind.executable}:${kind.subcommand}` : kind.executable;
}
