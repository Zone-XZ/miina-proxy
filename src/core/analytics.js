import path from "node:path";
import { readJson, writeJson } from "../lib/fs.js";
import { getProxyHome } from "../lib/paths.js";

function statsPath() {
  return path.join(getProxyHome(), "stats.json");
}

export async function recordStat(entry) {
  try {
    const current =
      (await readJson(statsPath(), {
        totalRuns: 0,
        totalRawBytes: 0,
        totalCompressedBytes: 0,
        commands: {}
      })) || {};

    current.totalRuns += 1;
    current.totalRawBytes += entry.rawBytes;
    current.totalCompressedBytes += entry.compressedBytes;
    current.commands[entry.key] ||= {
      runs: 0,
      rawBytes: 0,
      compressedBytes: 0
    };
    current.commands[entry.key].runs += 1;
    current.commands[entry.key].rawBytes += entry.rawBytes;
    current.commands[entry.key].compressedBytes += entry.compressedBytes;

    await writeJson(statsPath(), current);
  } catch (error) {
    if (!["ENOENT", "EACCES", "EPERM"].includes(error?.code)) {
      throw error;
    }
  }
}

export async function readStats() {
  return (
    (await readJson(statsPath(), {
      totalRuns: 0,
      totalRawBytes: 0,
      totalCompressedBytes: 0,
      commands: {}
    })) || {}
  );
}
