# Switching between the extension and the mod

Use one or the other, not both. When you switch, your open checklists for that folder come with you, with their tasks, notes, answers and screenshots.

## From VS Code to the mod

1. Run **Checklist Bridge: Use the Claude Code mod instead**. VS Code hands your checklists over and stops connecting Claude to the extension.
2. [Install the mod](Claude-Code-Mod#install) if you haven't.
3. Start a new chat.
4. Open `/checklist` and press **Continue here** on the checklist you want. `/checklist list` and `/checklist continue` do the same.

## From the mod to VS Code

1. Type `/checklist use-extension` in Claude Code.
2. Open the folder in VS Code. The extension takes your checklists back and connects Claude again.

You can also run **Checklist Bridge: Use this extension instead of the Claude Code mod** in VS Code.

A chat that was already open keeps working. Claude reads and changes the checklist in VS Code, and **Send now** there reaches that chat. New chats get the extension's tools.

`/checklist use-mod` switches back to the mod.

## Good to know

- **While your checklists are in the mod**, VS Code shows them read-only, with a **Switch back to VS Code** button at the top. That way nothing done in two places at once can be lost.
- **Installed the mod while the extension is connected?** The extension stays in use until you type `/checklist use-mod`.
- **Use only the mod?** VS Code leaves its checklists where they are.
- **The mod works per folder.** A VS Code window with no folder open keeps its checklists.
- **Subfolders.** A chat started in a subfolder of your project finds the checklists VS Code moved over. VS Code takes back the ones made there.
- A checklist that could not be moved stays in VS Code.
- Switching works when Claude runs in VS Code's own terminal too. VS Code follows `/checklist use-extension` and `/checklist use-mod` right away.

## Which one is on?

The file `~/.checklist-bridge/mode.json` says. If it's missing, the mod writes it the first time it starts: `extension` if the extension is already connected to Claude Code, otherwise `mod`.
