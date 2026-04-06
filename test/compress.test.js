import test from "node:test";
import assert from "node:assert/strict";
import { compressOutput } from "../src/core/compress.js";

test("compress git status groups files", () => {
  const sample = `On branch main
 M src/a.js
 M src/b.js
?? test/a.test.js
?? README.md
`;
  const result = compressOutput("git status", sample, "", 0);
  assert.match(result.text, /src: a\.js, b\.js/);
  assert.match(result.text, /\(root\): README\.md/);
});

test("compress grep groups matches", () => {
  const sample = `src/a.js:10:needle
src/a.js:11:needle2
src/b.js:8:needle3
test/a.test.js:4:needle4
`;
  const result = compressOutput("rg needle", sample, "", 0);
  assert.match(result.text, /src: 3 matches/);
  assert.match(result.text, /test: 1 matches/);
});

test("compress test failures keeps errors", () => {
  const sample = `running 2 tests
test good ... ok
test bad ... FAILED
thread 'bad' panicked at src/main.rs:10:5:
assertion failed: left == right
stack backtrace:
test result: FAILED. 1 passed; 1 failed
`;
  const result = compressOutput("cargo test", sample, "", 101);
  assert.match(result.text, /FAILED/);
  assert.match(result.text, /assertion failed/);
});
