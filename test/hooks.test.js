import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { installHook, uninstallHook, doctor, rollbackHook } from "../src/core/hooks.js";

async function setupClaudeHome() {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "miina-proxy-test-"));
  process.env.CLAUDE_HOME = path.join(tmp, ".claude");
  process.env.MIINA_PROXY_HOME = path.join(tmp, ".miina-proxy");
  await fs.mkdir(process.env.CLAUDE_HOME, { recursive: true });
  await fs.writeFile(
    path.join(process.env.CLAUDE_HOME, "settings.json"),
    JSON.stringify(
      {
        hooks: {
          PreToolUse: [
            {
              matcher: "AskUserQuestion",
              hooks: [{ type: "command", command: "cockpit-hook" }]
            }
          ]
        }
      },
      null,
      2
    )
  );
  return tmp;
}

test("install and uninstall hook preserves other entries", async () => {
  const tmp = await setupClaudeHome();
  await installHook();
  const state = await doctor();
  assert.equal(state.hasMiinaHook, true);
  assert.equal(state.backupExists, true);

  await uninstallHook();
  const settings = JSON.parse(
    await fs.readFile(path.join(process.env.CLAUDE_HOME, "settings.json"), "utf8")
  );
  assert.equal(settings.hooks.PreToolUse.length, 1);
  assert.equal(settings.hooks.PreToolUse[0].matcher, "AskUserQuestion");
  await fs.rm(tmp, { recursive: true, force: true });
});

test("rollback restores original settings", async () => {
  const tmp = await setupClaudeHome();
  await installHook();
  await rollbackHook();
  const settings = JSON.parse(
    await fs.readFile(path.join(process.env.CLAUDE_HOME, "settings.json"), "utf8")
  );
  assert.equal(settings.hooks.PreToolUse[0].matcher, "AskUserQuestion");
  await fs.rm(tmp, { recursive: true, force: true });
});
