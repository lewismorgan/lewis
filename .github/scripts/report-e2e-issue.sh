#!/usr/bin/env bash
# Opens or updates the single `e2e-prod` issue after a production e2e run.
# It never closes the issue: a later pass may only mean a test is flaky, so a
# human decides. The first pass after a failure is noted in a comment.
#
# Env:
#   RESULT        e2e job result: success | failure | cancelled
#   RUN_URL       link to the workflow run
#   SHA           tested commit (optional)
#   EVENT         triggering event (optional)
#   TARGET_URL    site under test
#   RESULTS_FILE  Playwright JSON report; may be missing if the run died early
#   REPORT_URL    download link for the HTML report (optional)
#   GH_TOKEN, GH_REPO
#   DEBUG=true    print the markdown instead of touching GitHub
set -euo pipefail

: "${RESULT:?RESULT is required}"
: "${RUN_URL:?RUN_URL is required}"
SHA="${SHA:-}"
EVENT="${EVENT:-manual}"
TARGET_URL="${TARGET_URL:-https://lewismorgan.dev}"
RESULTS_FILE="${RESULTS_FILE:-test-results/results.json}"
REPORT_URL="${REPORT_URL:-}"
DEBUG="${DEBUG:-false}"

LABEL=e2e-prod
MAX_LISTED=10   # failed tests listed in the issue; the rest are summarized
MAX_ERROR=1200  # characters of each error message
# Hidden in each report, to tell whether a pass has already been noted
FAILED_MARKER='<!-- e2e:failed -->'
PASSED_MARKER='<!-- e2e:passed -->'

HOST="${TARGET_URL#https://}"

HAS_RESULTS=false
if [ -s "$RESULTS_FILE" ] && jq -e .stats "$RESULTS_FILE" >/dev/null 2>&1; then
  HAS_RESULTS=true
fi

stat() {
  if [ "$HAS_RESULTS" = true ]; then
    jq -r ".stats.$1 // 0 | floor" "$RESULTS_FILE"
  else
    echo 0
  fi
}

PASSED=$(stat expected)
FAILED=$(stat unexpected)
FLAKY=$(stat flaky)
SKIPPED=$(stat skipped)
TOTAL=$((PASSED + FAILED + FLAKY))
SECONDS_TAKEN=$(($(stat duration) / 1000))
DURATION="$((SECONDS_TAKEN / 60))m $((SECONDS_TAKEN % 60))s"

plural() { [ "$1" -eq 1 ] && echo "$2" || echo "${2}s"; }

badge() { # label count color
  printf '![%s: %s](https://img.shields.io/badge/%s-%s-%s?style=for-the-badge) ' \
    "$1" "$2" "$1" "$2" "$3"
}

# Failed tests as a JSON array of {title, location, error}.
failed_tests() {
  jq --argjson max_error "$MAX_ERROR" '
    def walk_suite($path):
      (.specs[]? | . + {path: $path}),
      (.suites[]? | walk_suite($path + [.title]));
    [ .suites[]? | walk_suite([])
      | select(any(.tests[]; .status == "unexpected"))
      | {
          title: ((.path + [.title]) | join(" › ") | gsub("[\r\n]+"; " ")),
          location: "\(.file):\(.line)",
          error: (
            [ .tests[].results[] | .error.message // empty ]
            | last // "No error message recorded"
            | gsub("\u001b\\[[0-9;]*m"; "")
            | gsub("~~~"; "~ ~ ~")
            | if length > $max_error then .[:$max_error] + "\n… (truncated)" else . end
          )
        }
    ]' "$RESULTS_FILE"
}

details_table() {
  echo "| | |"
  echo "| --- | --- |"
  echo "| 🌐 **Site** | [$HOST]($TARGET_URL) |"
  echo "| 🔗 **Run** | [View logs]($RUN_URL)${REPORT_URL:+ · [📥 Download HTML report]($REPORT_URL)} |"
  if [ -n "$SHA" ]; then
    # A bare sha is auto-linked to the commit by GitHub
    echo "| 📦 **Commit** | $SHA |"
  fi
  echo "| ⚡ **Trigger** | \`$EVENT\` |"
  if [ "$HAS_RESULTS" = true ]; then
    echo "| ⏱️ **Duration** | $DURATION |"
  fi
}

failure_body() {
  if [ "$FAILED" -gt 0 ]; then
    echo "> [!CAUTION]"
    echo "> **$FAILED of $TOTAL tests are failing** on [$HOST]($TARGET_URL)"
    echo
    badge failed "$FAILED" d73a49
    badge passed "$PASSED" 2ea44f
    badge flaky "$FLAKY" dbab09
    badge skipped "$SKIPPED" 6a737d
    echo
  elif [ "$HAS_RESULTS" = true ] && [ "$TOTAL" -gt 0 ]; then
    echo "> [!WARNING]"
    echo "> The e2e job ended with **$RESULT**, but no test is marked as failed. Check the run logs."
  else
    echo "> [!WARNING]"
    echo "> **Failed before any tests ran** (job result: \`$RESULT\`). Check the run logs."
  fi
  echo
  details_table

  [ "$HAS_RESULTS" = true ] || return 0

  # Errors outside any test, e.g. global setup or the global timeout
  local global_errors
  global_errors=$(jq -r '[.errors[]?.message | gsub("\u001b\\[[0-9;]*m"; "") | gsub("~~~"; "~ ~ ~")] | join("\n\n")' "$RESULTS_FILE")
  if [ -n "$global_errors" ]; then
    printf '\n### 🧨 Run errors\n\n~~~text\n%s\n~~~\n' "${global_errors:0:$MAX_ERROR}"
  fi

  [ "$FAILED" -gt 0 ] || return 0

  local tests
  tests=$(failed_tests)

  printf '\n### ❌ Failed tests\n\n| # | Test | Location |\n| --- | --- | --- |\n'
  jq -r --argjson max "$MAX_LISTED" '
    .[:$max] | to_entries[]
    | "| \(.key + 1) | \(.value.title | gsub("\\|"; "\\|")) | `\(.value.location)` |"
  ' <<<"$tests"
  if [ "$FAILED" -gt "$MAX_LISTED" ]; then
    printf '\n_…and %s more. See the run logs for the full list._\n' "$((FAILED - MAX_LISTED))"
  fi

  printf '\n### 🔍 Error details\n\n'
  jq -r --argjson max "$MAX_LISTED" '
    .[:$max][]
    | "<details>\n<summary>💥 <b>\(.title | @html)</b></summary>\n\n~~~text\n\(.error)\n~~~\n\n</details>\n"
  ' <<<"$tests"

  printf '### 🛠️ Reproduce locally\n\n~~~bash\nPLAYWRIGHT_BASE_URL=%s%s pnpm test:e2e\n~~~\n' \
    "$TARGET_URL" "${SHA:+ VERCEL_GIT_COMMIT_SHA=$SHA}"
}

passing_body() {
  echo "> [!TIP]"
  echo "> ✅ **Passing again** on [$HOST]($TARGET_URL)"
  echo ">"
  echo "> This issue stays open in case a test is flaky. Close it once you've checked."
  echo
  if [ "$HAS_RESULTS" = true ]; then
    badge passed "$PASSED" 2ea44f
    badge flaky "$FLAKY" dbab09
    printf '\n\n'
  fi
  details_table
}

if [ "$RESULT" = success ]; then
  TITLE=""
  BODY="$(passing_body)"$'\n\n'"$PASSED_MARKER"
else
  if [ "$FAILED" -gt 0 ]; then
    TITLE="🚨 Production E2E: $FAILED $(plural "$FAILED" test) failing"
  else
    TITLE="🚨 Production E2E: run failed"
  fi
  BODY="$(failure_body)"$'\n\n'"$FAILED_MARKER"
fi

if [ "$DEBUG" = true ]; then
  [ -n "$TITLE" ] && printf 'Title: %s\n\n' "$TITLE"
  printf '%s\n' "$BODY"
  exit 0
fi

ISSUE=$(gh issue list --label "$LABEL" --state open --limit 1 --json number --jq '.[0].number // empty')

if [ "$RESULT" = success ]; then
  [ -n "$ISSUE" ] || exit 0
  # Comment once per recovery, not on every later pass
  LAST=$(gh issue view "$ISSUE" --json body,comments --jq \
    '[.body, .comments[].body | select(contains("<!-- e2e:"))] | last // ""')
  if [[ "$LAST" != *"$PASSED_MARKER"* ]]; then
    gh issue comment "$ISSUE" --body "$BODY"
  fi
elif [ -n "$ISSUE" ]; then
  gh issue edit "$ISSUE" --title "$TITLE"
  gh issue comment "$ISSUE" --body "$BODY"
else
  gh issue create --title "$TITLE" --label "$LABEL" --body "$BODY"
fi
