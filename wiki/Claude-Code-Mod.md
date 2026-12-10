# The Claude Code mod

Checklist Bridge also comes as a **mod for Claude Code**. The same checklist runs inside Claude Code, as a pane next to the chat. You don't need VS Code. It works in the terminal, the Claude desktop app and the VS Code Claude panel.

Mods are new in Claude Code, so you need a recent version. If `/plugin install` doesn't know the mod, update Claude Code.

## Install

Type this in Claude Code:

```
/plugin install checklist-bridge --marketplace Akshat270/checklist-bridge
```

Answer `y` to add the marketplace, pick a scope, then start a new chat.

- From a shell: `claude plugin install checklist-bridge --marketplace Akshat270/checklist-bridge`.
- In the desktop app: click **+** next to the prompt box, then **Plugins**, **Add marketplace** with `Akshat270/checklist-bridge`, then **Add plugin**.

## Use it

When Claude adds tasks or asks a question, the checklist opens next to the chat. Type `/checklist` to open it yourself.

- The next task is open at the top of **To do**. Add a note if you like, then press **Done, share with Claude** (or **Couldn't do it, share note**). Press any other task to open it instead.
- In a note, Enter saves it (Claude sees it once you share the task) and Shift+Enter starts a new line. A note too long for its field is shown in full under it.
- For a question, pick an option (or type *Something else*), then press **Answer**.
- What you shared folds into **Shared with Claude** at the bottom. Open it to see what Claude has read, or to take something back.
- On the phone app you can tick and share, but not type notes.

### Screenshots

Take one to the clipboard (Win+Shift+S on Windows, Cmd+Ctrl+Shift+4 on a Mac), then press **Paste screenshot** on the task. You can also type an image file's path. On Linux, pasting needs `wl-clipboard` or `xclip`.

### Keys

With the checklist focused (Ctrl+X, then Tab):

| Key | Does |
|---|---|
| `d` | Done |
| `n` | Couldn't do it |
| `v` | Paste screenshot |
| `c` | Copy the task's command |
| `a` | Away |
| `b` | I'm back |
| `1`–`9` | Pick an option |
| `s` | Send now |

The keys are also listed at the bottom of the checklist.

### Commands

| Command | Does |
|---|---|
| `/checklist` | Opens the checklist |
| `/checklist away 18:30` | Away until then. `45m`, `2h`, `6:30pm` work too. See [Away mode](Away-Mode) |
| `/checklist back` | Ends away mode |
| `/checklist list` | Lists earlier checklists in this folder |
| `/checklist continue 2` | Makes number 2 from the list this chat's checklist |
| `/checklist use-extension` | Switches to the VS Code extension |
| `/checklist use-mod` | Switches back to the mod |

### Light terminal

Type `/config` in Claude Code and set Checklist Bridge's **Colors** to `light`. The default is `dark`.

## Where it keeps things

Checklists are saved per folder in `~/.checklist-bridge/mod`. Screenshots are image files on your disk. Other chats in the same folder, and VS Code, can change the same files, so the mod reads them again before every change.

## Next

[Switching between the extension and the mod](Switching-Between-Extension-and-Mod)
