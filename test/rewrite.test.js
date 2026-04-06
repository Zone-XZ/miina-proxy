import test from "node:test";
import assert from "node:assert/strict";
import { rewriteCommand } from "../src/core/rewrite.js";

test("rewrite supported command", () => {
  const rewritten = rewriteCommand("git status");
  assert.match(rewritten, /miina-proxy\.js' run --shell/);
});

test("skip blocked command", () => {
  assert.equal(rewriteCommand("curl https://example.com"), null);
});

test("skip unsupported git subcommand", () => {
  assert.equal(rewriteCommand("git push origin main"), null);
});
