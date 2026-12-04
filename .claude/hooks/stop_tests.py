#!/usr/bin/env python3
"""Stop hook: when the working tree has changes, run both test suites before
the agent may stop. A failure (exit 2) sends the tail of the output back to
the agent so it fixes the change instead of reporting it as done.

Skips when nothing changed, and when this stop was already continued by the
hook once (stop_hook_active), so it can't loop.
"""
import json
import os
import subprocess
import sys

SUITES = [
    ["python3", "-m", "unittest", "discover", "-s", "tests"],
    ["node", "--test", "tests/"],
]


def main() -> int:
    try:
        event = json.load(sys.stdin)
    except ValueError:
        event = {}
    if event.get("stop_hook_active"):
        return 0
    root = os.environ.get("CLAUDE_PROJECT_DIR") or event.get("cwd") or os.getcwd()
    changed = subprocess.run(
        ["git", "status", "--porcelain"], cwd=root, capture_output=True, text=True
    ).stdout.strip()
    if not changed:
        return 0
    for cmd in SUITES:
        if cmd[0] == "node":
            tests = sorted(
                os.path.join("tests", f)
                for f in os.listdir(os.path.join(root, "tests"))
                if f.endswith(".test.cjs")
            )
            cmd = ["node", "--test", *tests]
        run = subprocess.run(cmd, cwd=root, capture_output=True, text=True)
        if run.returncode != 0:
            tail = "\n".join((run.stdout + run.stderr).splitlines()[-40:])
            print(
                f"Tests fail with your changes: {' '.join(cmd[:4])}\n{tail}\n"
                "Fix the change, not the test. Never skip or delete a test to get green.",
                file=sys.stderr,
            )
            return 2
    return 0


if __name__ == "__main__":
    sys.exit(main())
