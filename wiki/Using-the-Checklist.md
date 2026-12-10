# Using the checklist

Claude adds tasks to your checklist while you keep talking. You work through them at your own pace and share each one when it's ready.

## Tasks and questions

- **Tasks** (t1, t2…) are things for you to do by hand.
- **Questions** (q1, q2…) are decisions Claude left for you. See [Questions for later](Questions-for-Later).

The small label at the right edge of each item is its id. It's the name Claude uses for it. Click it to copy it, then paste it into the chat. Ids are never renumbered.

## One checklist per chat

- Each chat's checklist opens in the VS Code window where that chat runs. Two agents in the same window get two checklists.
- Every checklist names its chat. The tab, the top of the checklist and the sidebar list show the chat's title, or the name you gave it with `/rename`. A chat with no title yet is shown by when it started.
- When a chat ends, its checklist says so at the top, and the sidebar list shows *(chat ended)*. Nothing you share there reaches Claude.
- Resume a chat, or reload VS Code, and the chat gets its checklist back with everything you shared. If it doesn't, see [Connecting a checklist to another chat](#connecting-a-checklist-to-another-chat).

## Working through tasks

- **The next task is open and highlighted.** It stays in its group. If that group is collapsed, the group opens. After you share a task, the panel scrolls to the next one. Every other task is a one-line row you can click to open.
- **Urgent tasks turn red** and become the next task.
- **Details and Copy.** A task can have details (where to click, what to watch for) and a command or value with a one-click **Copy**.
- **Notes and screenshots.** Add a note. Paste a screenshot, drag one in, or click the picture icon in the note box. Screenshots reach Claude only with the task they belong to.
- **Tick** a task when you've done it.

## Sharing

Claude can't see a task until you share it.

- **Share** one task, or tick several and press **Share all**.
- Share a task as **not done**, with a note about what went wrong.
- **Take back** hides a shared task from Claude again so you can change it. It works until Claude has read it.
- Shared tasks move to **Shared with Claude**, which shows whether Claude has read each one.
- The progress bar counts shared tasks only.

To hand a shared task to Claude right away, see [Send now](Send-Now).

## Tags

Claude can tag tasks *urgent*, *important*, *quick*, *optional* or *blocked*. Tags decide the order of tasks that can be done in any order.

## Steps and phases

- When tasks must be done one after another, Claude puts them in an **ordered group**. They show as numbered steps in Claude's order. Tags never move them. Claude can reorder steps later if the plan changes. Steps you already shared stay where they are.
- For a bigger job with stages (set up, then test, then go live), Claude can put the groups themselves in order. They show as Phase 1 of 3, Phase 2 of 3 and so on. Steps are numbered across all the phases, and only the next step is open.

## Hide, close and tidy up

- **Closing a tab only hides the checklist.** The **Claude checklists** icon in the activity bar lists every checklist, with show, hide and close. Click one to open it.
- **Closing a checklist for good** asks first and says what is still waiting on you: tasks not shared, questions not answered, answers not shared. It tells Claude. The next tasks Claude adds start a new checklist.
- **Finished checklists put themselves away.** When nothing is left for you to do and nothing has happened on a checklist for a week, its tab closes. It stays in the sidebar list. A week later, if it is still untouched, it is closed for good. If you open it again, it stays. Anything new on it starts the wait again.
- Checklists survive a window reload.

## Connecting a checklist to another chat

A resumed chat gets its checklist back by itself. If it doesn't, or the checklist says its chat has ended:

1. Press **Connect to a chat…** at the top of the checklist, on its row in the **Claude checklists** list, or run **Checklist Bridge: Connect to a chat…**.
2. Pick the running chat that should have it. If that chat only has an empty checklist, the empty one makes way.

## Keyboard and screen readers

- Tab moves through the checklist. Enter or Space opens and shuts a task.
- In a question, the arrow keys move between the choices.
- Enter shows a screenshot full size. Escape closes it.
- Screen readers say what colours and icons show: urgent, shared as done or not done, and whether Claude has read it.
- Light, dark and high-contrast themes are supported.
