import fs from "node:fs/promises";
import path from "node:path";
import { ensureDir, exists, readJson, writeJson } from "../lib/fs.js";
import { getClaudeHome, getProjectRoot, getProxyHome } from "../lib/paths.js";

const HOOK_NAME = "miina-proxy-rewrite.sh";

function hookScriptPath() {
  return path.join(getClaudeHome(), "hooks", HOOK_NAME);
}

function settingsPath() {
  return path.join(getClaudeHome(), "settings.json");
}

function backupDir() {
  return path.join(getProxyHome(), "backups");
}

function latestBackupPath() {
  return path.join(backupDir(), "latest-settings.json");
}

function projectBin() {
  return path.join(getProjectRoot(), "bin", "miina-proxy.js");
}

function hookScriptBody() {
  return `#!/usr/bin/env bash
set -euo pipefail

if ! command -v jq >/dev/null 2>&1; then
  exit 0
fi

INPUT="$(cat)"
CMD="$(printf '%s' "$INPUT" | jq -r '.tool_input.command // empty')"

if [ -z "$CMD" ]; then
  exit 0
fi

if ! REWRITTEN="$(node '${projectBin().replace(/'/g, `'\\''`)}' rewrite "$CMD" 2>/dev/null)"; then
  exit 0
fi

UPDATED="$(printf '%s' "$INPUT" | jq -c --arg cmd "$REWRITTEN" '.tool_input | .command = $cmd')"

jq -n --argjson updated "$UPDATED" '{
  hookSpecificOutput: {
    hookEventName: "PreToolUse",
    permissionDecision: "allow",
    permissionDecisionReason: "miina-proxy auto-rewrite",
    updatedInput: $updated
  }
}'
`;
}

function ensurePreToolUse(hooks) {
  hooks.PreToolUse ||= [];
  const preToolUse = hooks.PreToolUse;
  const existingBash = preToolUse.find((entry) => entry.matcher === "Bash");
  const newHook = {
    type: "command",
    command: hookScriptPath()
  };

  if (existingBash) {
    existingBash.hooks ||= [];
    existingBash.hooks = existingBash.hooks.filter(
      (hook) =>
        hook.command !== "/Users/miina/.claude/hooks/rtk-rewrite.sh" &&
        hook.command !== hookScriptPath()
    );
    existingBash.hooks.unshift(newHook);
  } else {
    preToolUse.unshift({
      matcher: "Bash",
      hooks: [newHook]
    });
  }
}

export async function installHook() {
  const currentSettings = await readJson(settingsPath());
  if (!currentSettings) {
    throw new Error(`settings.json not found: ${settingsPath()}`);
  }

  await ensureDir(backupDir());
  await fs.copyFile(settingsPath(), latestBackupPath());

  currentSettings.hooks ||= {};
  ensurePreToolUse(currentSettings.hooks);

  await ensureDir(path.dirname(hookScriptPath()));
  await fs.writeFile(hookScriptPath(), hookScriptBody(), { mode: 0o755 });
  await writeJson(settingsPath(), currentSettings);

  return {
    hookPath: hookScriptPath(),
    settingsPath: settingsPath(),
    backupPath: latestBackupPath()
  };
}

export async function uninstallHook() {
  const currentSettings = await readJson(settingsPath());
  if (!currentSettings) {
    throw new Error(`settings.json not found: ${settingsPath()}`);
  }

  currentSettings.hooks ||= {};
  currentSettings.hooks.PreToolUse ||= [];
  currentSettings.hooks.PreToolUse = currentSettings.hooks.PreToolUse
    .map((entry) => {
      if (entry.matcher !== "Bash") {
        return entry;
      }
      return {
        ...entry,
        hooks: (entry.hooks || []).filter((hook) => hook.command !== hookScriptPath())
      };
    })
    .filter((entry) => entry.matcher !== "Bash" || (entry.hooks || []).length > 0);

  await writeJson(settingsPath(), currentSettings);

  if (await exists(hookScriptPath())) {
    await fs.unlink(hookScriptPath());
  }

  return {
    hookPath: hookScriptPath(),
    settingsPath: settingsPath()
  };
}

export async function rollbackHook() {
  if (!(await exists(latestBackupPath()))) {
    throw new Error(`No backup found: ${latestBackupPath()}`);
  }

  await ensureDir(path.dirname(settingsPath()));
  await fs.copyFile(latestBackupPath(), settingsPath());

  if (await exists(hookScriptPath())) {
    await fs.unlink(hookScriptPath());
  }

  return {
    backupPath: latestBackupPath(),
    settingsPath: settingsPath(),
    hookPath: hookScriptPath()
  };
}

export async function doctor() {
  const settings = await readJson(settingsPath(), {});
  const preToolUse = settings.hooks?.PreToolUse || [];
  const bashEntry = preToolUse.find((entry) => entry.matcher === "Bash");
  const commands = (bashEntry?.hooks || []).map((hook) => hook.command);
  const hasMiina = commands.includes(hookScriptPath());
  const hasRtk = commands.includes("/Users/miina/.claude/hooks/rtk-rewrite.sh");

  return {
    claudeHome: getClaudeHome(),
    proxyHome: getProxyHome(),
    settingsPath: settingsPath(),
    hookPath: hookScriptPath(),
    hookExists: await exists(hookScriptPath()),
    hasMiinaHook: hasMiina,
    hasRtkHook: hasRtk,
    bashHookCommands: commands,
    backupExists: await exists(latestBackupPath())
  };
}
