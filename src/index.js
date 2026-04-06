import { commandDoctor } from "./commands/doctor.js";
import { commandGain } from "./commands/gain.js";
import { commandInit } from "./commands/init.js";
import { commandRewrite } from "./commands/rewrite.js";
import { commandRollback } from "./commands/rollback.js";
import { commandRun } from "./commands/run.js";
import { commandUninstall } from "./commands/uninstall.js";

function help() {
  return `miina-proxy

Usage:
  miina-proxy rewrite '<cmd>'
  miina-proxy run <cmd...>
  miina-proxy run --shell '<cmd>'
  miina-proxy init -g
  miina-proxy uninstall -g
  miina-proxy rollback
  miina-proxy doctor
  miina-proxy gain
`;
}

export async function main(argv) {
  const [subcommand, ...rest] = argv;

  switch (subcommand) {
    case "rewrite":
      return commandRewrite(rest);
    case "run":
      return commandRun(rest);
    case "init":
      return commandInit(rest);
    case "uninstall":
      return commandUninstall(rest);
    case "rollback":
      return commandRollback(rest);
    case "doctor":
      return commandDoctor(rest);
    case "gain":
      return commandGain(rest);
    case "-h":
    case "--help":
    case undefined:
      process.stdout.write(help());
      return;
    default:
      throw new Error(`Unknown subcommand: ${subcommand}`);
  }
}
