# Troubleshooting

Not on this list? [Open an issue](https://github.com/Akshat270/checklist-bridge/issues). Include the first lines of *View > Output > Checklist Bridge*: they show the version.

## VS Code extension

**It says it couldn't find Claude Code.**
If Claude Code is installed somewhere unusual, set `checklistBridge.claudePath` to the full path of the `claude` command, then run **Checklist Bridge: Connect Claude Code**. The warning also offers **Try in a terminal**, which runs the setup in a VS Code terminal. Its shell often finds `claude` when VS Code can't.

**`/mcp` shows `checklist` as failed.**
Run **Checklist Bridge: Connect Claude Code** again and start a new chat. With no Node.js, the connection uses VS Code's own runtime, so VS Code must be installed in its usual place.

**Claude doesn't have the checklist tools.**
Start a **new** chat. Claude Code loads tools when a chat starts.

**I'd rather connect by hand.**
Set `checklistBridge.autoConnect` to `false`, run **Checklist Bridge: Copy Claude Code setup command**, and paste it into a terminal. **Disconnect Claude Code** removes the connection.

**Claude says no VS Code window is running.**
Open VS Code with the extension installed, then ask Claude to try again.

**The checklist opened in the wrong window.**
See *View > Output > Checklist Bridge* for which window each chat picked and why. The order is in [How it works](How-It-Works#which-window-gets-the-checklist).

**Claude doesn't notice what I shared.**
Claude reads the checklist when it replies. Send any message, even "done", or use [Send now](Send-Now).

**The checklist says its chat has ended.**
Use **Connect to a chat…**. See [Using the checklist](Using-the-Checklist#connecting-a-checklist-to-another-chat).

**Send now only gives me "Copy for chat".**
Claude is idle in the Claude panel and can't be woken from outside. Paste the line into the chat. To avoid this, see the table in [Send now](Send-Now).

**An update didn't install.**
Run **Checklist Bridge: Check for updates**. Cursor and VSCodium can use the [install script](https://github.com/Akshat270/checklist-bridge#installing-the-newest-build-from-github) from the README.

## The mod

**It says your checklists are in the VS Code extension.**
Only one of the two is on at a time. Type `/checklist use-mod` in Claude Code to use the mod.

**The checklist doesn't show.**
Type `/checklist` to open it. If `/plugin install` doesn't know the mod, update Claude Code. Mods are new.

**Paste screenshot does nothing on Linux.**
Install `wl-clipboard` (Wayland) or `xclip` (X11).

**The colours are hard to read.**
Type `/config` and set Checklist Bridge's **Colors** to match your terminal (`dark` or `light`).
