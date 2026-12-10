# How it works

## The idea

Checklist Bridge is a hand-off channel from Claude to you, not a to-do app. Claude writes the tasks. You confirm each one. Claude's view is limited to what you confirmed.

1. Claude adds the tasks.
2. You work at your own pace.
3. You press **Share**.
4. Claude reads what you shared.

## The VS Code extension

```
Claude Code chat ──stdio──> connector (one per chat: an MCP server)
                               │  finds its VS Code window in ~/.checklist-bridge/windows/
                               ▼
VS Code window ── local HTTP server (127.0.0.1, per-window token) ── the extension
                                                                     ├─ checklist data and Claude's tools
                                                                     ├─ the panel (webview tabs)
                                                                     └─ saving, screenshots, setup, updates
```

- The extension copies a small **connector** to `~/.checklist-bridge/connector/` and registers it with Claude Code as the user-level MCP server `checklist`.
- Each Claude chat starts its own connector. The connector keeps no checklist. Every tool call goes to the chat's VS Code window, which owns the checklist.
- Claude Code talks to the window over `127.0.0.1` only, with a random token.
- Checklists are saved in VS Code's storage for the workspace (or global storage for a window with no folder). Screenshots are separate image files.

### Which window gets the checklist

The connector picks a window in this order:

1. The window the chat was started from.
2. The window Claude Code's own VS Code integration is connected to.
3. The window that has the chat's project folder open.
4. The window you used most recently.

*View > Output > Checklist Bridge* shows the choice and why.

## The mod

The mod is a Claude Code plugin with a hooks module. It has no connector and needs no VS Code. It registers the tools, the `/checklist` command, the pane and Claude's instructions inside Claude Code.

Its checklists are files in `~/.checklist-bridge/mod/<folder key>/`. Other chats in the same folder and VS Code can change them too, so the mod reads them before every change and saves right after.

## Extension or mod, one at a time

`~/.checklist-bridge/mode.json` says which is on. Switching hands the checklists across. See [Switching between the extension and the mod](Switching-Between-Extension-and-Mod).

A mod chat that was running when you switched to VS Code keeps its mod tools, but passes its calls to the VS Code window, so you see one checklist.

## Safe saving

- Saving writes a temporary file, then renames it, and retries when Windows has the file locked.
- The extension saves when the window shuts down.
- When VS Code closes all tabs during shutdown, that is not saved as "hidden".

## More

The code layout and the rules for changing it are in [CLAUDE.md](https://github.com/Akshat270/checklist-bridge/blob/main/CLAUDE.md). See also [Contributing](Contributing).
