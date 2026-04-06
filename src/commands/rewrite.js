import { rewriteCommand } from "../core/rewrite.js";

export async function commandRewrite(args) {
  const command = args.join(" ").trim();
  if (!command) {
    throw new Error("rewrite requires a command string");
  }
  const rewritten = rewriteCommand(command);
  if (!rewritten) {
    process.exitCode = 1;
    return;
  }
  process.stdout.write(`${rewritten}\n`);
}
