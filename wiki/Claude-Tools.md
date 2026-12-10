# Claude's tools

Claude gets a few tools. You never call them yourself. This page explains what Claude can do, and what it can't.

| Tool | What it does |
|---|---|
| `checklist_add_tasks` | Adds tasks, each with optional details, a command to copy, tags and a group, and opens the checklist. It doesn't wait: you work at your own pace. |
| `checklist_ask` | Asks you a question in the **Decide** section, with options, details and Claude's recommendation. It doesn't wait. |
| `checklist_read` | Returns only what you shared: tasks done or not done, your answers, your notes, and your screenshots as images. Everything else shows as "waiting". |
| `checklist_wait` | Waits until you share something, then returns it. Claude uses it only when your input is the only thing left. (VS Code extension only. The mod doesn't need it.) |
| `checklist_edit` | Renames the checklist, rewords tasks, changes tags and groups, orders steps and phases, updates or withdraws questions, or removes tasks. |

## The rules

- **Claude sees only what you share.** Unshared tasks and unanswered questions show as "waiting". It can't see drafts.
- **Claude doesn't assume.** It's told to call `checklist_read` at the start of each reply while anything is waiting, and before relying on any manual step or decision.
- **It can't change what you shared.** Wording of a task you already shared, or a question you already answered, is fixed. Tags and group can still change.
- **Ids stay.** Existing items keep their ids (t1, q1). Nothing is renumbered.

## Where the instructions come from

The tools carry Claude's instructions with them (`SERVER_INSTRUCTIONS` in `src/model.ts`). If you ran **Make every Claude Code chat use checklists**, a short extra instruction in `~/.claude/CLAUDE.md` tells Claude to use the checklist for manual steps. The mod has its own copy of the instructions, reworded for the mod.
