import { uninstallHook } from "../core/hooks.js";

export async function commandUninstall(args) {
  if (!args.includes("-g")) {
    throw new Error("Only global uninstall is supported. Use: miina-proxy uninstall -g");
  }
  const result = await uninstallHook();
  process.stdout.write(`${JSON.stringify({ ok: true, ...result }, null, 2)}\n`);
}
