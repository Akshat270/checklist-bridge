# Checklist Bridge for Claude Code

A checklist for every Claude Code chat. When Claude needs you to do something by hand, or needs a decision, it adds it to the checklist. You work through it at your own pace and share what you did. Claude keeps going meanwhile.

No VS Code needed. It works in the terminal, the Claude desktop app and the VS Code Claude panel.

## Install

In Claude Code:

```
/plugin install checklist-bridge --marketplace Akshat270/checklist-bridge
```

Then start a new chat.

## Use it

- When Claude adds tasks or asks a question, the checklist opens in a pane next to the chat. Type `/checklist` to open it yourself.
- Tasks (t1, t2…) are things for you to do. Questions (q1, q2…) are decisions Claude left for you.
- Add a note, then press **Done, share with Claude**. Claude only sees what you share.
- **Send now** hands what you shared to Claude as a message.
- **☾ Away** tells Claude you're away for a while. It does what it safely can and leaves the rest on the checklist.
- `/checklist list` and `/checklist continue` bring back earlier checklists from the same folder.

The full guide, with every key and command, is in the [main README](https://github.com/Akshat270/checklist-bridge#use-it-without-vs-code).

## Settings

**Colors:** `dark` or `light`. Set it in `/config` to match your terminal.

## Your data

Everything stays on your computer. The plugin sends nothing over the internet and has no accounts, analytics or telemetry.

**What it saves.** Your checklists (tasks, questions, notes and answers) are saved as JSON files in `~/.checklist-bridge/mod/<folder>/`. Screenshots you paste are saved as PNG files there too. There is no limit on how long they are kept: they stay until you delete the folder.

**What it reads.**
- `~/.checklist-bridge/` (its own files, and the files the VS Code extension writes there, if you use it).
- Claude Code's `~/.claude.json`, once, to see whether the VS Code extension is already connected, so it doesn't switch on at the same time.
- Claude Code's `ide/<port>.lock` file, to find the VS Code window a chat was started from.
- The environment variables `HOME`, `USERPROFILE`, `OS`, `CLAUDE_CONFIG_DIR`, `CLAUDE_CODE_SSE_PORT`, `CHECKLIST_BRIDGE_HOME` and `CHECKLIST_BRIDGE_WINDOW`.

**What it runs.**
- `uname -s` at the start of a chat (macOS and Linux), to know which clipboard tool to use.
- Only when you press **Paste screenshot**, one clipboard command to save the image on your clipboard to a file: `powershell.exe` on Windows, `osascript` on macOS, or `wl-paste` / `xclip` on Linux. It reads the clipboard only then.

**What it connects to.** Only `127.0.0.1`, the local Checklist Bridge VS Code window, and only if you switched the checklist to the VS Code extension. The requests carry a random token that the extension created on your computer.

**What Claude sees.** Only what you share: a task you press **Done, share with Claude** on, or an answer you give. Drafts, unshared notes and unshared screenshots are not visible to Claude.

The plugin adds four tools for Claude (`checklist_add_tasks`, `checklist_ask`, `checklist_read`, `checklist_edit`) and the `/checklist` command. It adds a short section to Claude's instructions that explains how to use them.

## Also in VS Code

Checklist Bridge also comes as a [VS Code extension](https://marketplace.visualstudio.com/items?itemName=Akshat270.checklist-bridge). Use one at a time; switching moves your checklists across.

## Licence

MIT. See [LICENSE](LICENSE). Source: <https://github.com/Akshat270/checklist-bridge>
