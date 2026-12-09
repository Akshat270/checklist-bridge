# Send now

Claude reads your checklist when it replies. **Send now** hands what you shared to Claude straight away, so you don't have to write a message.

## How it reaches Claude (VS Code extension)

| Where Claude is running | What Send now does |
|---|---|
| Claude is **waiting** on the checklist (it does this when only your input is left) | Nothing to do. Your answer reaches it the moment you share it. The panel shows *Claude is waiting for you*. |
| In a **VS Code terminal** | Types a one-line update into that terminal and presses Enter, only while Claude is still running there. |
| Started with **channels** (**Checklist Bridge: Start Claude with Send now**) | Pushes the update into the chat, even while Claude is idle. Channels are a [Claude Code research preview](https://code.claude.com/docs/en/channels), so Claude asks you to confirm when it starts. |
| Idle in the **Claude panel** | Claude can't be woken from outside, so the button becomes **Copy for chat**. It copies a one-line update for you to paste. |

Send now works for shared tasks too.

## In the mod

**Send now** (or the `s` key) hands what you shared to Claude as a message. If Claude is busy, it gets the message as soon as it finishes.

## If Claude doesn't notice what you shared

Send any message, even "done". Claude reads the checklist when it replies.
