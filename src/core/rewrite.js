import path from "node:path";
import { getProjectRoot } from "../lib/paths.js";
import { shellEscape } from "../lib/shell.js";
import { classifyCommand } from "./targets.js";

export function rewriteCommand(command) {
  const target = classifyCommand(command);
  if (!target.supported) {
    return null;
  }

  const binPath = path.join(getProjectRoot(), "bin", "miina-proxy.js");
  return `node ${shellEscape(binPath)} run --shell ${shellEscape(command)}`;
}
