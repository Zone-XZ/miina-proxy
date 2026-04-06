import os from "node:os";
import path from "node:path";

export function getHomeDir() {
  return process.env.HOME || os.homedir();
}

export function getClaudeHome() {
  return process.env.CLAUDE_HOME || path.join(getHomeDir(), ".claude");
}

export function getProxyHome() {
  return (
    process.env.MIINA_PROXY_HOME ||
    path.join(getHomeDir(), ".local", "state", "miina-proxy")
  );
}

export function getProjectRoot() {
  return path.resolve(path.dirname(new URL(import.meta.url).pathname), "..", "..");
}
