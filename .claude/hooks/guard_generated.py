#!/usr/bin/env python3
"""PreToolUse hook: refuse hand edits to generated files.

brief-pipeline/data/index.json is built by brief-pipeline/scripts/build_index.py
(and rebuilt on main by .github/workflows/build-brief-index.yml). Exit 2 blocks
the edit and shows the message below to the agent.
"""
import json
import os
import sys

GENERATED = {
    "brief-pipeline/data/index.json": "python3 brief-pipeline/scripts/build_index.py",
}


def main() -> int:
    try:
        event = json.load(sys.stdin)
    except ValueError:
        return 0
    path = (event.get("tool_input") or {}).get("file_path") or ""
    root = os.environ.get("CLAUDE_PROJECT_DIR") or event.get("cwd") or os.getcwd()
    rel = os.path.relpath(os.path.abspath(os.path.join(root, path)), root)
    if rel in GENERATED:
        print(
            f"{rel} is generated. Do not edit it by hand. "
            f"Change the brief files, then run: {GENERATED[rel]}",
            file=sys.stderr,
        )
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main())
