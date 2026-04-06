# miina-proxy

`miina-proxy` is a local-only CLI proxy for Claude Code Bash tools. It rewrites supported commands to a Node wrapper that compresses command output before it reaches the model.

## Goals

- No telemetry
- No external network calls
- Claude Code `PreToolUse` hook support
- Coexists with existing AGI Cockpit hooks
- One-command install, uninstall, and rollback

## Commands

```bash
miina-proxy rewrite 'git status'
miina-proxy run --shell 'git status'
miina-proxy init -g
miina-proxy uninstall -g
miina-proxy rollback
miina-proxy doctor
miina-proxy gain
```

## Compression strategies

1. Smart filtering: remove blank lines, comments, and noisy boilerplate.
2. Grouping: fold file and search output by directory.
3. Truncation: keep key headers, failure context, and tail summaries.
4. Deduplication: merge repeated lines with counts.

## Supported MVP commands

- `git status`, `git diff`, `git log`
- `rg`, `grep`
- `ls`, `find`
- `cat`, `head`, `tail`
- `npm test`, `cargo test`

## Security

- No HTTP client dependencies
- Local analytics only at `~/.local/state/miina-proxy/stats.json`
- `curl`, `wget`, `aws`, `gcloud`, `terraform` are excluded from rewrite
- Audit with `npm run audit:network`
