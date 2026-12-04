#!/usr/bin/env python3
"""PostToolUse hook: after an edit to assets/css/style.css, tell the agent to
run ./bump-css.sh so learners' cached CSS is replaced. Exit 2 shows the
message to the agent; the edit itself already happened.
"""
import json
import os
import sys


def main() -> int:
    try:
        event = json.load(sys.stdin)
    except ValueError:
        return 0
    path = (event.get("tool_input") or {}).get("file_path") or ""
    if os.path.normpath(path).endswith(os.path.join("assets", "css", "style.css")):
        print(
            "You edited assets/css/style.css. Run ./bump-css.sh before you commit, "
            "or learners keep the old cached CSS.",
            file=sys.stderr,
        )
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main())
