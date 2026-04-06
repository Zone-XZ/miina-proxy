import { rollbackHook } from "../core/hooks.js";

export async function commandRollback() {
  const result = await rollbackHook();
  process.stdout.write(`${JSON.stringify({ ok: true, ...result }, null, 2)}\n`);
}
