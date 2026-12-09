# Getting started

This page installs the VS Code extension. Don't use VS Code? Go to [The Claude Code mod](Claude-Code-Mod).

## You need

- VS Code 1.85 or newer.
- [Claude Code](https://docs.claude.com/en/docs/claude-code/overview), in the terminal or as the VS Code extension.
- Node.js is used if you have it. If not, VS Code's built-in runtime runs the connector.
- macOS, Windows or Linux.

## Install

1. In VS Code, open the Extensions view, search for **Checklist Bridge** and click **Install**. Or run:
   ```
   code --install-extension Akshat270.checklist-bridge
   ```
   No Marketplace (Cursor, VSCodium)? Download the `.vsix` from the [README](https://github.com/Akshat270/checklist-bridge#install). In the Extensions view click `…`, then **Install from VSIX…**, and pick the file.
2. Wait a moment. The extension connects itself to Claude Code the first time VS Code starts, and tells you when it's done. There's no command to type.
3. Start a **new** Claude chat. Claude Code loads its tools when a chat starts.
4. Type `/mcp` in the chat. `checklist` should say connected.

## Try it

- Run **Checklist Bridge: Open an example checklist** from the Command Palette. It shows the panel without Claude.
- Run **Checklist Bridge: Getting started** for a walkthrough.
- In a new chat, ask Claude to set something up that needs you to click through a dashboard. It adds tasks to your checklist.

## If Claude Code isn't installed yet

The extension says so. Install Claude Code, then click **Connect Claude Code** in the **Claude checklists** sidebar.

## Make every chat use checklists (optional)

Without this step, Claude uses the checklist when it thinks of it, or when you ask. With it, every Claude Code chat on your computer puts manual steps on the checklist by itself.

Run **Checklist Bridge: Make every Claude Code chat use checklists**. (The extension also offers it after it connects.) It makes two small changes:

1. A short instruction in `~/.claude/CLAUDE.md`, inside clearly marked comments.
2. `"mcp__checklist"` in `permissions.allow` in `~/.claude/settings.json`, so Claude doesn't ask before each checklist call. The original file is backed up first. A settings file with comments is never rewritten.

Run **Checklist Bridge: Undo Claude Code setup** to remove both.

### Doing it by hand

Add this to `~/.claude/CLAUDE.md`:

```markdown
## Manual steps (Checklist Bridge)
Whenever I need to do something by hand, like create an account or API key, run a command, change a setting, click
through a dashboard, test something or tell you a value, add it to my checklist with the checklist_add_tasks tool
instead of writing the steps in your reply. While this chat's checklist has waiting tasks, call checklist_read at
the start of each reply. Only trust tasks I have shared. If the checklist tools aren't available, give the steps in
your reply as usual.
```

Then add `"mcp__checklist"` to `permissions.allow` in `~/.claude/settings.json`.

## Updates

If you installed from the Marketplace, VS Code updates the extension like any other. The extension also keeps itself up to date from the GitHub repo, which covers `.vsix` installs. It checks shortly after VS Code starts and every few hours after that. When there is a newer version, it downloads it, checks its SHA-256, installs it and offers **Reload window**.

- **Checklist Bridge: Check for updates** checks right away.
- The setting `checklistBridge.autoUpdate` turns updates off.

## Next

- [Using the checklist](Using-the-Checklist)
- [Troubleshooting](Troubleshooting)
