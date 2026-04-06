#!/usr/bin/env node
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import path from "node:path";

const execFileAsync = promisify(execFile);
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const proxyBin = path.join(root, "bin", "miina-proxy.js");
const command = process.argv.slice(2).join(" ").trim();

if (!command) {
  process.stderr.write("Usage: npm run compare:rtk -- '<cmd>'\n");
  process.exit(1);
}

async function runNode(args) {
  try {
    const { stdout, stderr } = await execFileAsync("node", args, { cwd: process.cwd() });
    return `${stdout}${stderr}`;
  } catch (error) {
    return `${error.stdout || ""}${error.stderr || ""}`;
  }
}

async function runRaw(cmd) {
  try {
    const { stdout, stderr } = await execFileAsync(process.env.SHELL || "zsh", ["-lc", cmd]);
    return `${stdout}${stderr}`;
  } catch (error) {
    return `${error.stdout || ""}${error.stderr || ""}`;
  }
}

async function runRtk(cmd) {
  try {
    const { stdout, stderr } = await execFileAsync("rtk", cmd.split(" "));
    return `${stdout}${stderr}`;
  } catch (error) {
    return `${error.stdout || ""}${error.stderr || ""}`.trim() || "(rtk unavailable for this command)";
  }
}

const [raw, proxy, rtk] = await Promise.all([
  runRaw(command),
  runNode([proxyBin, "run", "--shell", command]),
  runRtk(command)
]);

const report = {
  command,
  rawBytes: Buffer.byteLength(raw),
  proxyBytes: Buffer.byteLength(proxy),
  rtkBytes: Buffer.byteLength(rtk),
  rawPreview: raw.split("\n").slice(0, 20),
  proxyPreview: proxy.split("\n").slice(0, 20),
  rtkPreview: rtk.split("\n").slice(0, 20)
};

process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
