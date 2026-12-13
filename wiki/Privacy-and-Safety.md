# Privacy and safety

## Your data stays on your computer

- Checklists, notes and screenshots are stored in VS Code's own storage for the workspace.
- The mod keeps its checklists in `~/.checklist-bridge/mod` and its screenshots as image files on your disk.
- Claude Code talks to the extension on `127.0.0.1` only, with a random token.
- Screenshots reach Claude only when you share the task they're attached to.
- The mod sends nothing over the internet.

## The one network request

The extension checks for updates. It reads `latest.json` from the GitHub repo. Turn it off with `checklistBridge.autoUpdate`.

## The web page

The [web page](https://akshat270.github.io/checklist-bridge/) is separate from the extension and the mod. It counts visits with [GoatCounter](https://www.goatcounter.com), without cookies or personal data. The extension and the mod do not.

## Updates are checked

A downloaded update is checked against the SHA-256 in `latest.json` before it is installed.

## A project can't change how it behaves

`updateRepo`, `autoUpdate`, `autoConnect` and `claudePath` decide where updates come from and which program runs. They are read only from your **user** settings. A project's `.vscode/settings.json` can't change them.

## What setup changes

If you run **Make every Claude Code chat use checklists**, two files change: `~/.claude/CLAUDE.md` (a marked block) and `~/.claude/settings.json` (one permission). The settings file is backed up first. **Undo Claude Code setup** removes both.

## What Claude can see

Only what you shared. Unshared tasks, drafts and unanswered questions show as "waiting". See [Claude's tools](Claude-Tools).
