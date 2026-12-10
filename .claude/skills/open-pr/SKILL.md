---
name: open-pr
description: Push the current branch, open or update its pull request (stacked automatically when the branch builds on another open PR), wait for CI, and report whether checks passed or failed. Use when asked to open, make, or push a PR. Runs in the background, so keep working while it does.
argument-hint: '[notes for the description, e.g. what you tested]'
context: fork
allowed-tools:
  - Bash(git status *)
  - Bash(git fetch *)
  - Bash(git log *)
  - Bash(git diff *)
  - Bash(git merge-base *)
  - Bash(git rev-list *)
  - Bash(git push -u origin *)
  - Bash(gh pr list *)
  - Bash(gh pr view *)
  - Bash(gh pr create *)
  - Bash(gh pr edit *)
  - Bash(gh pr checks *)
  - Bash(gh stack link *)
  - Bash(gh run view *)
---

Open a pull request for the current branch and report its CI result to the agent that called you. You can't see that agent's conversation. Everything you know comes from git, GitHub, and these notes from the caller:

<notes>$ARGUMENTS</notes>

## Limits

Don't commit, edit source, fix failing checks, force-push, or merge (`gh pr merge`, `gh stack merge`). The caller decides what happens next. If something blocks you, stop and report it.

## 1. Preflight

- `git status -sb`. Stop if on `main` or detached. Uncommitted changes don't ship: carry on, but list them in your report.
- `git fetch origin`, then `git log --oneline origin/main..HEAD`. Stop if there are no commits.

## 2. Find the base

`gh pr list --state open --limit 50 --json number,headRefName,baseRefName,url`

A different open PR is a **parent** if its branch is in this branch's history and not already in main:

- `git merge-base --is-ancestor origin/<headRefName> HEAD` succeeds, and
- `git rev-list --count origin/main..origin/<headRefName>` is above 0.

With several parents, take the one with the fewest commits in `origin/<headRefName>..HEAD`. The base is that PR's branch; with no parent it is `main`.

If an open PR's branch shares commits with yours but is not an ancestor (the parent moved on), stop and report that the branch needs a rebase.

## 3. Push and open the PR

`git push -u origin <branch>`. If the push is rejected, stop and report it.

If this branch already has an open PR, keep its title and description, except to add a missing `Fixes #<n>` line with `gh pr edit <number> --body-file <file>`. Otherwise write the description to a temp file and run `gh pr create --base <base> --head <branch> --title <title> --body-file <file>`.

- **Title:** Conventional Commits, `type(scope): imperative summary`, 72 characters at most.
- **Body:** based on `git log` and `git diff origin/<base>...HEAD`, so a stacked PR describes only its own layer. Sections: `## Changes`, `## Testing`, and `## Check before merging` only if there is a real risk or manual step. For a stacked PR, start with `Stacked on #<parent>.`
- **Linked issues:** if the notes or commit messages say this PR fixes an issue, put `Fixes #<n>` on its own line, one per issue, so merging (squash included) closes it. The number must directly follow the keyword: `Fixes the bug (#12)` closes nothing. For an issue that is only related, write `Refs #<n>`.
- **Testing:** list only what the notes or commit messages say was run. If they say nothing, write "Not run locally; see CI."
- End the body with the attribution line from your instructions, if you have one.

On a GitHub 5xx error, check `gh pr list --head <branch>` before retrying, so you don't create a duplicate.

## 4. Link the stack

Only if there is a parent: `gh stack link <bottom PR> ... <parent PR> <this PR>`, every PR in the chain, bottom to top. Follow `baseRefName` down to `main` to find them.

## 5. Wait for checks

Run `gh pr checks <number> --watch --interval 20` with a 600000 ms timeout.

- "no checks reported" just after pushing means they haven't registered. Retry for up to 2 minutes.
- `e2e` starts only after the Vercel deployment finishes, so it can appear late. When the watch exits, run `gh pr checks <number>` once more and watch again if anything is pending.
- Docs-only or `.claude/`-only changes skip the app jobs. Skipped is not a failure.
- Stop waiting after 20 minutes and report PENDING.

For each failed check, get the cause with `gh run view <run-id> --log-failed`.

## 6. Report

Your final message goes to the calling agent. Use this shape:

```
RESULT: PASSED | FAILED | PENDING | BLOCKED
PR: <url> (base: <branch>, stacked on #<n> if so)
CHECKS: <passed> passed, <failed> failed, <skipped> skipped, <pending> pending
FAILURES: <check name: the relevant error lines, run URL>
NOTES: <uncommitted files, blockers, anything the caller must act on>
```

Omit `FAILURES` and `NOTES` when empty. Report PASSED only if every check finished and none failed.
