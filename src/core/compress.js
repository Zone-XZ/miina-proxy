import path from "node:path";
import { formatKey } from "./targets.js";

function normalizeLines(text) {
  return String(text)
    .replace(/\r\n/g, "\n")
    .split("\n");
}

function dedupeLines(lines) {
  const counted = new Map();
  for (const line of lines) {
    counted.set(line, (counted.get(line) || 0) + 1);
  }
  return [...counted.entries()].map(([line, count]) =>
    count > 1 ? `${line} [x${count}]` : line
  );
}

function truncateMiddle(lines, limit, tail = 8) {
  if (lines.length <= limit) {
    return lines;
  }
  const head = Math.max(0, limit - tail - 1);
  const omitted = lines.length - head - tail;
  return [
    ...lines.slice(0, head),
    `... ${omitted} lines omitted ...`,
    ...lines.slice(-tail)
  ];
}

function filterNoise(lines) {
  return lines.filter((line) => {
    const trimmed = line.trim();
    if (!trimmed) {
      return false;
    }
    if (/^(#|\/\/|\* ?|\/\*)/.test(trimmed)) {
      return false;
    }
    if (/^(npm notice|Done in \d|Finished in \d)/i.test(trimmed)) {
      return false;
    }
    return true;
  });
}

function groupPaths(lines) {
  const groups = new Map();

  for (const line of lines) {
    const cleaned = line.replace(/^[A-Z? MADRCU! ]+\s+/, "");
    const dir = path.dirname(cleaned);
    const key = dir === "." ? "(root)" : dir;
    if (!groups.has(key)) {
      groups.set(key, []);
    }
    groups.get(key).push(path.basename(cleaned));
  }

  return [...groups.entries()].flatMap(([dir, names]) => {
    const preview = names.slice(0, 6).join(", ");
    const suffix = names.length > 6 ? `, +${names.length - 6} more` : "";
    return [`${dir}: ${preview}${suffix}`];
  });
}

function compressGitStatus(lines) {
  const kept = lines.filter((line) => {
    const trimmed = line.trim();
    return (
      trimmed.startsWith("On branch") ||
      trimmed.startsWith("Your branch") ||
      trimmed.startsWith("Changes not staged") ||
      trimmed.startsWith("Changes to be committed") ||
      trimmed.startsWith("Untracked files") ||
      /^[ MADRCU?!]{1,2}\s+/.test(line)
    );
  });

  const meta = kept.filter((line) => !/^[ MADRCU?!]{1,2}\s+/.test(line));
  const fileLines = kept.filter((line) => /^[ MADRCU?!]{1,2}\s+/.test(line));
  return [...meta, ...groupPaths(fileLines)];
}

function compressGitDiff(lines) {
  const kept = lines.filter((line) => {
    const trimmed = line.trim();
    return (
      trimmed.startsWith("diff --git") ||
      trimmed.startsWith("index ") ||
      trimmed.startsWith("--- ") ||
      trimmed.startsWith("+++ ") ||
      trimmed.startsWith("@@") ||
      /^[+-](?![+-])/.test(line)
    );
  });
  return truncateMiddle(dedupeLines(kept), 80, 14);
}

function compressGitLog(lines) {
  const kept = [];
  let current = [];
  for (const line of lines) {
    if (line.startsWith("commit ")) {
      if (current.length) {
        kept.push(current[0]);
      }
      current = [line];
      continue;
    }
    if (!current.length && line.trim()) {
      kept.push(line.trim());
    }
    if (current.length && line.trim() && !/^Author:|^Date:/.test(line.trim())) {
      current.push(line.trim());
    }
  }
  if (current.length) {
    kept.push(current.slice(0, 2).join(" "));
  }
  return truncateMiddle(dedupeLines(kept), 40, 8);
}

function compressSearch(lines) {
  const matches = lines.filter((line) => /:\d+:/.test(line) || /-\d+-/.test(line));
  const groups = new Map();
  for (const line of matches) {
    const fileMatch = line.match(/^(.*?)(?::\d+:|-\d+-)/);
    const file = fileMatch ? fileMatch[1] : line;
    const dir = path.dirname(file);
    const key = dir === "." ? "(root)" : dir;
    if (!groups.has(key)) {
      groups.set(key, []);
    }
    groups.get(key).push(line);
  }
  const output = [];
  for (const [dir, group] of groups.entries()) {
    output.push(`${dir}: ${group.length} matches`);
    output.push(...group.slice(0, 4));
    if (group.length > 4) {
      output.push(`... ${group.length - 4} more matches in ${dir}`);
    }
  }
  return truncateMiddle(output, 80, 10);
}

function compressPathList(lines) {
  const items = lines.filter((line) => line.trim());
  return groupPaths(items);
}

function compressCatLike(lines) {
  return truncateMiddle(dedupeLines(filterNoise(lines)), 60, 12);
}

function compressTestFailure(lines) {
  const priority = lines.filter((line) =>
    /(fail|failed|error|panic|assert|expected|actual|stack|trace|Caused by|FAILURES|test result)/i.test(line)
  );
  const source = priority.length ? priority : lines;
  return truncateMiddle(dedupeLines(filterNoise(source)), 80, 16);
}

function genericCompress(lines, failed) {
  const filtered = dedupeLines(filterNoise(lines));
  return truncateMiddle(filtered, failed ? 90 : 50, failed ? 16 : 10);
}

export function compressOutput(command, stdout, stderr, exitCode) {
  const key = formatKey(command);
  const merged = [stdout, stderr].filter(Boolean).join(stdout && stderr ? "\n" : "");
  const rawLines = normalizeLines(merged).filter((line, index, all) => !(index === all.length - 1 && line === ""));
  const failed = exitCode !== 0;

  let lines;
  switch (key) {
    case "git:status":
      lines = compressGitStatus(rawLines);
      break;
    case "git:diff":
      lines = compressGitDiff(rawLines);
      break;
    case "git:log":
      lines = compressGitLog(rawLines);
      break;
    case "rg":
    case "grep":
      lines = compressSearch(rawLines);
      break;
    case "ls":
    case "find":
      lines = compressPathList(rawLines);
      break;
    case "cat":
    case "head":
    case "tail":
      lines = compressCatLike(rawLines);
      break;
    case "npm:test":
    case "cargo:test":
      lines = compressTestFailure(rawLines);
      break;
    default:
      lines = genericCompress(rawLines, failed);
      break;
  }

  const text = lines.join("\n");
  return {
    text,
    rawBytes: Buffer.byteLength(merged, "utf8"),
    compressedBytes: Buffer.byteLength(text, "utf8")
  };
}
