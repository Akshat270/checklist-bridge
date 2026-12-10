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

## Screenshots and permission questions

A screenshot you paste is saved as an image file, and Claude opens it with its own Read tool. Claude Code asks you before it opens a file outside your project. To stop the question for Checklist Bridge's files only, add this rule to `permissions.allow` in your Claude Code settings:

```
"Read(~/.checklist-bridge/**)"
```

If you set `CHECKLIST_BRIDGE_HOME`, or the rule doesn't stop the question on your system (for example on Windows), write the full path of your Checklist Bridge folder instead of `~/.checklist-bridge`.

The plugin never changes your permission settings or answers a permission question itself.

## What it does on your computer

Everything stays on your computer. The plugin sends nothing over the internet and has no accounts, analytics or telemetry.

**What it writes.** Only inside `~/.checklist-bridge/` (or the folder `CHECKLIST_BRIDGE_HOME` names):
- `mod/<folder>/<id>.json` and `<id>.json.bak`: each checklist (tasks, questions, notes and answers), and a backup of it.
- `mod/<folder>/folder.txt`: the project folder that checklist folder belongs to.
- `mod/images/*.png`: screenshots you paste. (An image file you type a path for stays where it is. The checklist only keeps its path.)
- `mode.json`: whether the mod or the VS Code extension is on, and when that was set. The VS Code extension reads this file and follows it: it decides which of the two holds your checklists. It is the only file another program acts on. The plugin always writes it in the same place, directly inside the Checklist Bridge folder.

The plugin deletes only one thing: the empty file that a failed screenshot paste leaves on Linux. Otherwise files stay until you delete the folder. If you also use the VS Code extension, it may tidy up screenshots that no checklist uses. It never writes to Claude Code's settings, hooks, `CLAUDE.md`, a build or start-up file, or any file another program runs.

**What it reads.**
- Its own files in `~/.checklist-bridge/`, and the files the VS Code extension writes there if you use it.
- Claude Code's `~/.claude.json`, once, only to see whether an MCP server named `checklist` (the VS Code extension's) is already connected. That file can hold credentials. The plugin looks at nothing else in it and never stores or sends it.
- Claude Code's `ide/<port>.lock` file, only for the process number of the VS Code window. That file can hold a token. The plugin reads the process number and nothing else.
- The environment variables `HOME`, `USERPROFILE`, `OS`, `CLAUDE_CONFIG_DIR`, `CLAUDE_CODE_SSE_PORT`, `CHECKLIST_BRIDGE_HOME` and `CHECKLIST_BRIDGE_WINDOW`.
- The clipboard, only when you press **Paste screenshot**.

**What it runs.** The programs below, with fixed commands, and nothing that comes from a file or from the network. The plugin fetches nothing from the internet, so no command it runs can come from a server.

| Program | Why | When |
| --- | --- | --- |
| `uname -s` | To know whether this is macOS or Linux, and so which clipboard tool to use. | At the start of a chat, on macOS and Linux. |
| `powershell.exe` | To save the image on your clipboard to a file. | When you press **Paste screenshot** on Windows. |
| `osascript` | The same. | When you press **Paste screenshot** on macOS. |
| `sh`, which runs `wl-paste` or `xclip` | The same. | When you press **Paste screenshot** on Linux. |

The commands are built in `hooks/clipboard.ts` and shown in full below. The file to write is passed in the `CB_SHOT` environment variable, never inside the command. The plugin starts no other program, and it calls no shell tool or agent.

<details>
<summary>The exact clipboard commands</summary>

Windows:

```
powershell.exe -NoProfile -NonInteractive -STA -Command "Add-Type -AssemblyName System.Windows.Forms, System.Drawing; $i = [System.Windows.Forms.Clipboard]::GetImage(); if ($i) { $i.Save($env:CB_SHOT, [System.Drawing.Imaging.ImageFormat]::Png); 'ok' } else { 'none' }"
```

macOS (`osascript` reads the clipboard as a PNG and writes it to `CB_SHOT`; the script is in `hooks/clipboard.ts`).

Linux:

```
sh -c 'f="$CB_SHOT"; mkdir -p "$(dirname "$f")"; command -v wl-paste >/dev/null 2>&1 || command -v xclip >/dev/null 2>&1 || { echo notool; exit 0; }; { wl-paste --no-newline --type image/png > "$f" 2>/dev/null || xclip -selection clipboard -t image/png -o > "$f" 2>/dev/null; } && [ -s "$f" ] && echo ok || { rm -f "$f"; echo none; }'
```

</details>

**What it connects to.** One host: `127.0.0.1` (this computer). It is the only network address in the plugin. The call is `$.http.fetch`, to `http://127.0.0.1:<port>`, at the port of the Checklist Bridge VS Code window on your computer, and only after you switched the checklist to the VS Code extension (`/checklist use-extension`). It sends:
- Claude's checklist tool calls: the tool's name and its arguments (the task or question text Claude wrote), the chat's id and its folder.
- A request for the messages you sent with **Send now** in VS Code.

Each request carries a random token that the extension created on your computer. The plugin doesn't fetch anything from the internet, and it never runs a command it got back from the window.

**What it puts in prompts.** When you press **Send now**, or the VS Code window sends one, it submits a message to the chat. When the checklist is in the mod, the message is a summary of what you shared: which tasks are done or not, your notes, your answers, and the path of each screenshot. When the checklist is in VS Code, the plugin submits the message the extension sends for **Send now**, and doesn't change it. That message comes from the VS Code window on your own computer. Those are the only two places the plugin submits a prompt. It never puts the contents of your files, the conversation or any credential into a prompt.

**What it changes in Claude's instructions.** While the mod is on, it adds a short section to Claude's instructions that explains the checklist tools and how to use them. When your checklist is in VS Code, it adds one more paragraph saying so. It changes nothing else.

**Hooks it uses.**
- `session.start` and `session.end`: set up and stop its timers, and load the checklists.
- `prompt.compose`: adds the instructions above.
- `tool.call`: answers calls to its own four tools, `checklist_add_tasks`, `checklist_ask`, `checklist_read` and `checklist_edit`. When your checklist is in VS Code it passes those four calls to the window. It also refuses calls to the VS Code extension's own tools (`mcp__checklist__...`) while the mod is on, and tells Claude to use the mod's tools instead. It leaves every other tool call alone.
- `command.run`: handles `/checklist` and nothing else.
- `ui.render`: draws the checklist pane.

It makes random ids for checklists and tasks with the built-in `crypto.randomUUID`, and falls back to `Math.random` where that isn't available. That is the only use of `crypto`.

**What Claude sees.** Only what you share: a task you press **Done, share with Claude** on, or an answer you give. Drafts, unshared notes and unshared screenshots are not visible to Claude.

## Also in VS Code

Checklist Bridge also comes as a [VS Code extension](https://marketplace.visualstudio.com/items?itemName=Akshat270.checklist-bridge). Use one at a time; switching moves your checklists across.

## Licence

MIT. See [LICENSE](LICENSE). Source: <https://github.com/Akshat270/checklist-bridge>
