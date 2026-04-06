import { spawn } from "node:child_process";
import { recordStat } from "../core/analytics.js";
import { compressOutput } from "../core/compress.js";
import { formatKey } from "../core/targets.js";

function parseCommand(args) {
  if (args[0] === "--shell") {
    const command = args.slice(1).join(" ").trim();
    if (!command) {
      throw new Error("run --shell requires a command");
    }
    return command;
  }
  const command = args.join(" ").trim();
  if (!command) {
    throw new Error("run requires a command");
  }
  return command;
}

export async function commandRun(args) {
  const command = parseCommand(args);

  const result = await new Promise((resolve, reject) => {
    const child = spawn(process.env.SHELL || "zsh", ["-lc", command], {
      env: process.env,
      cwd: process.cwd()
    });

    let stdout = "";
    let stderr = "";

    child.stdout.on("data", (chunk) => {
      stdout += chunk;
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });
    child.on("error", reject);
    child.on("close", (code) => {
      resolve({ stdout, stderr, code: code ?? 1 });
    });
  });

  const compressed = compressOutput(command, result.stdout, result.stderr, result.code);
  if (compressed.text) {
    process.stdout.write(`${compressed.text}\n`);
  }

  await recordStat({
    key: formatKey(command),
    rawBytes: compressed.rawBytes,
    compressedBytes: compressed.compressedBytes
  });

  process.exitCode = result.code;
}
