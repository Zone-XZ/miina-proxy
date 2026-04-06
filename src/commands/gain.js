import { readStats } from "../core/analytics.js";

function percentSaved(rawBytes, compressedBytes) {
  if (!rawBytes) {
    return 0;
  }
  return Math.round((1 - compressedBytes / rawBytes) * 1000) / 10;
}

export async function commandGain() {
  const stats = await readStats();
  const commands = Object.entries(stats.commands || {}).map(([name, entry]) => ({
    command: name,
    runs: entry.runs,
    rawBytes: entry.rawBytes,
    compressedBytes: entry.compressedBytes,
    savedPercent: percentSaved(entry.rawBytes, entry.compressedBytes)
  }));

  const payload = {
    totalRuns: stats.totalRuns || 0,
    totalRawBytes: stats.totalRawBytes || 0,
    totalCompressedBytes: stats.totalCompressedBytes || 0,
    savedPercent: percentSaved(stats.totalRawBytes || 0, stats.totalCompressedBytes || 0),
    commands
  };

  process.stdout.write(`${JSON.stringify(payload, null, 2)}\n`);
}
