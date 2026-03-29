#!/bin/bash
set -eo pipefail

if [ -z "$1" ] || [ -z "$2" ]; then
  echo "Usage: $0 <plan-and-prd> <iterations>"
  exit 1
fi

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
IMAGE_NAME="ralph-runner"

# Load OAuth token from file if not already set
if [ -z "$CLAUDE_CODE_OAUTH_TOKEN" ] && [ -f ~/.claude_auth.txt ]; then
  CLAUDE_CODE_OAUTH_TOKEN="$(cat ~/.claude_auth.txt)"
fi

# Build the Docker image if it doesn't exist (or rebuild with --build flag)
if [[ "$3" == "--build" ]] || ! docker image inspect "$IMAGE_NAME" &>/dev/null; then
  echo "Building Ralph Docker image..."
  docker build -t "$IMAGE_NAME" -f "$PROJECT_DIR/Dockerfile.ralph" "$PROJECT_DIR"
fi

# jq filter to extract streaming text from assistant messages
stream_text='select(.type == "assistant").message.content[]? | select(.type == "text").text // empty | gsub("\n"; "\r\n") | . + "\r\n\n"'

# jq filter to extract final result
final_result='select(.type == "result").result // empty'

for ((i=1; i<=$2; i++)); do
  tmpfile=$(mktemp)
  trap "rm -f $tmpfile" EXIT

  commits=$(git log -n 5 --format="%H%n%ad%n%B---" --date=short 2>/dev/null || echo "No commits found")
  prompt=$(cat ralph/prompt.md)

  # Run Claude inside Docker container with project bind-mounted
  # --dangerously-skip-permissions: no approval prompts (autonomous mode)
  # -v mount: shares your project folder into the container
  # Auth: passes OAuth token (Max subscription) or API key
  docker run --rm \
    -v "$PROJECT_DIR:/workspace" \
    -e CLAUDE_CODE_OAUTH_TOKEN="${CLAUDE_CODE_OAUTH_TOKEN}" \
    -e ANTHROPIC_API_KEY="${ANTHROPIC_API_KEY}" \
    "$IMAGE_NAME" \
    claude \
      --verbose \
      --print \
      --output-format stream-json \
      --dangerously-skip-permissions \
      "Previous commits: $commits Plan and PRD: $1 $prompt" \
  | grep --line-buffered '^{' \
  | tee "$tmpfile" \
  | jq --unbuffered -rj "$stream_text"

  result=$(jq -r "$final_result" "$tmpfile")

  if [[ "$result" == *"<promise>NO MORE TASKS</promise>"* ]]; then
    echo "Ralph complete after $i iterations."
    exit 0
  fi
done
