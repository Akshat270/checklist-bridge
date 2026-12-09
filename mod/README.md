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

Everything stays on your computer. Checklists are saved in `~/.checklist-bridge/mod`, and screenshots are image files on your disk. The plugin talks only to `127.0.0.1` (the Checklist Bridge VS Code extension, if you also use it). It sends nothing over the internet.

## Also in VS Code

Checklist Bridge also comes as a [VS Code extension](https://marketplace.visualstudio.com/items?itemName=Akshat270.checklist-bridge). Use one at a time; switching moves your checklists across.

## Licence

MIT. See [LICENSE](LICENSE). Source: <https://github.com/Akshat270/checklist-bridge>
