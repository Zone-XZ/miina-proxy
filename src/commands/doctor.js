import { doctor } from "../core/hooks.js";

export async function commandDoctor() {
  const result = await doctor();
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
}
