import { installHook } from "../core/hooks.js";

export async function commandInit(args) {
  if (!args.includes("-g")) {
    throw new Error("Only global install is supported. Use: miina-proxy init -g");
  }
  const result = await installHook();
  process.stdout.write(`${JSON.stringify({ ok: true, ...result }, null, 2)}\n`);
}
