# Changelog

## Unreleased
- Checklist Bridge now has a web page, at akshat270.github.io/checklist-bridge. It shows what the extension and the mod do, how to install each, and the changelog.
- The web page has a small demo you can try, a privacy page, and the docs from the wiki. It also shows the newest version in a bar you can close.
- **Changed (the mod):** Claude Code now asks before Claude opens a screenshot you shared, like it does for any file outside your project. The mod no longer answers that question for you. To stop the question, add `"Read(~/.checklist-bridge/**)"` to `permissions.allow` in your Claude Code settings.
- The mod's README now lists everything it saves, reads, runs and connects to.

## 0.9.1
- **New:** if a checklist's chat has ended, or a chat you resumed didn't get its checklist back, press **Connect to a chat…** (at the top of the checklist, in the **Claude checklists** list, or from the Command Palette) and pick the chat that should have it.
- **Fixed:** after VS Code reloads, a chat that is still running is known again within seconds, so **Send now** works without waiting for the chat's next message.
- **Fixed:** a chat's name and its checklist are also found when something sits between Claude Code and Checklist Bridge, as can happen on Windows.

## 0.9.0
- **Each checklist names its chat.** Its tab, the top of the checklist and the **Claude checklists** list show the chat's title from the Claude panel, or the name you gave it with `/rename`. With several chats in one project, you can tell their checklists apart. If the chat has no title yet, it shows when the chat started.
- **You see when a chat has ended.** When you close a chat, its checklist says so at the top, and the list shows *(chat ended)*. Claude won't see what you share there, so you know before you spend time on it.
- **A chat you reopen gets its checklist back.** Resume a chat, or reload VS Code, and Claude keeps the same checklist instead of starting a new one.
- **Finished checklists put themselves away.** When nothing is left for you to do on a checklist and nothing has happened on it for a week, its tab closes. It stays in the **Claude checklists** list. If it's still untouched a week later, it's closed for good. Open it again and it stays until you close it, and anything new on it starts the wait again.

## 0.8.1
- **Fixed:** you can now select and copy the text of a task or question. Selecting it no longer opens or closes the task.

## 0.8.0
- **Use it without VS Code.** Checklist Bridge now also comes as a mod for Claude Code, so the checklist shows in a pane next to the chat in the terminal or the Claude desktop app. Install it with `/plugin install checklist-bridge --marketplace Akshat270/checklist-bridge`.
- The mod's checklist has a new look: actions at the top, framed cards, a key bar at the bottom, and a **copy** button for commands. For a light terminal, set **Colors** to `light` in `/config`.
- In the mod, press **☾ Away** to tell Claude you're away for 30 min, 1 h, 2 h or 4 h. The checklist counts down the time left, with **+30 min** and **I'm back**.
- In the mod, press **Paste screenshot** to add the screenshot on your clipboard to a task. Claude can open the screenshots you share without asking each time.
- You can switch between the VS Code extension and the mod at any time, and your open checklists come with you. In VS Code, run *Checklist Bridge: Use the Claude Code mod instead*; in Claude Code, type `/checklist use-extension` to come back.
- While your checklists are in the mod, their tabs in VS Code say so at the top, with a **Switch back to VS Code** button. A window with no folder open keeps its checklists in VS Code, and so does a checklist that could not be moved.
- Switching works when Claude runs in VS Code's own terminal too: VS Code follows `/checklist use-extension` and `/checklist use-mod` right away, without clicking away and back. A checklist you worked on in the mod opens in VS Code when it comes back.
- After `/checklist use-extension`, the chat you are in keeps its checklist: Claude reads and changes it in VS Code, and **Send now** in VS Code reaches that chat. Before, it had to be a new chat.
- A Claude Code chat started in a subfolder of your project finds the checklists VS Code moved over, and VS Code takes back the ones made there.
- After switching to the mod, open `/checklist` and press **Continue here** to pick up a checklist that came from VS Code. A chat that was already open follows the switch within a few seconds.
- If you install the mod while the VS Code extension is connected, the extension stays in use until you type `/checklist use-mod`. If you started with the mod, opening VS Code no longer switches it off and takes its checklists.
- In the mod, a note too long for its field is shown in full under it, in the same frame, as you type. Enter saves the note, and it stays in the field. Shift+Enter starts a new line, and the field grows with each line.
- The mod's checklist fits narrow panes: ids, labels and buttons stay whole, and long task names wrap under themselves. **Shared with Claude** is green.

## 0.7.2
- **Easier to use with a keyboard.** Every row opens with Enter or Space, answered questions too. Task ids and screenshots can be reached with Tab, and a screenshot shown full size closes with Escape. With one choice to pick, the arrow keys move between the choices. When Claude updates the checklist, the focus stays where it was.
- **Screen readers now hear what the colours and icons show:** urgent or important, shared as done or not done, and whether Claude has read it.
- **High-contrast light themes** now use the darker colours, so tags and marks are easy to read on white.
- **Fixed:** the away card said "tomorrow" even after midnight had passed. Claude is now told "tomorrow" only until midnight, too.
- Closing a checklist now also warns you about questions you haven't answered and answers you haven't shared.
- The "Claude is waiting" banner and the away card are no longer tinted, so the next task stands out.
- The first line in *View > Output > Checklist Bridge* now shows the version, and the folder it was loaded from.
- **The next task stays in its group.** It used to be pulled out and shown above every group (unless it was a numbered step). Now it stays where it belongs, open and highlighted. If it is in a group you collapsed, the group opens, and after you share a task the panel scrolls to the next one.

## 0.7.1
- The README and Marketplace page now show a short video of Checklist Bridge in action, with a link to the full 44-second video.
- **Fixed:** steps in an ordered group or phase no longer pile on top of each other. Since 0.7.0 each step was squashed to one short line, so their text overlapped.

## 0.7.0
- **Fixed:** a task Claude moved into an ordered group and removed in the same edit no longer comes back.
- **Away mode.** Leaving for a while? Click the moon icon on a checklist, pick when you'll be back, and confirm. Until then Claude doesn't wait for your answers: it does what it safely can without you, adds what it skipped to the checklist, and stops with a short summary. The card shows the time left, with **+30 min** if you're running late. Press **I'm back** to end it early. It also ends by itself. Nothing wakes Claude when it ends, so an idle chat doesn't cost you anything.

## 0.6.1
- **A new Marketplace page and README.** New banner and screenshots that show steps and phases, a short "how it works", a feature list, tips on when to use it, and a FAQ.
- Easier to find: a plainer description and more search keywords.

## 0.6.0
- **Steps that must be done in order now show in order.** Claude can mark a group of tasks as steps. They show as Step 1, Step 2 and so on, in Claude's order. An *important* or *urgent* tag no longer moves a later step to the top.
- **Roadmaps with stages.** Claude can mark groups as phases that must be done one after another, for example *Setting up*, then *Testing*, then *Wrapping up*. The phases show in order (Phase 1 of 3…), the steps are numbered across all of them (Step 4 of 7), and only the first open step is next.
- The next task stays in its group when it is a step. If you collapse its group, the group says *next task inside*. Tasks that can be done in any order are still sorted by their tags.
- Claude can reorder the steps later if the plan changes. Steps you have already shared stay where they are.
- **Open tasks are shorter.** *Add image* is now a small picture icon in the corner of the note box. You can still paste an image into the note.
- **Task ids** (t1, q2…) now sit at the right edge of each row, not in front of the title. Click one to copy it, as before.

## 0.5.1
- Fixed checklists going missing after **Reload Window**. If the old window was slow to close, the new one skipped your checklists and never looked again, so the tab stayed closed and the list was empty. It now keeps looking and brings them back as soon as they are free.
- Clicking a checklist in the **Claude checklists** list now always opens it and brings it to the front. Before, clicking one that was already open (for example behind other tabs) closed it. Use the eye button on the row to hide a checklist.

## 0.5.0
- When several VS Code windows are open as the extension installs, only one of them connects Claude Code and says so (they used to all connect at once, each showing a message).
- **Every task and question shows its id** (t1, q2…), the same one Claude uses, so when Claude says "clear q1" you can find it. Click an id to copy it into the chat. Claude is also told to give a few words of the title with the id.
- Fixed the **Share** button and the urgent mark being pushed past the edge of a collapsed task that has a long title or group name. Long group names now end in "…".
- **Security: a project's settings can no longer redirect updates or run programs.** `checklistBridge.updateRepo`, `autoUpdate`, `autoConnect` and `claudePath` are now read only from your own user settings. Before, a repository's `.vscode/settings.json` (in a trusted folder) could point the updater at another repo, or name a program to run as `claude`.
- **Disconnect stays disconnected.** Automatic connecting happens until the first success. If the connection is later removed outside VS Code, you're asked once whether to reconnect instead of it being re-added silently.
- The connection now uses Node.js by its full path, so it works however Claude Code is started, and it repairs itself if that Node.js is upgraded or removed.
- "Start a new Claude chat" in *Getting started* is ticked by Claude's first checklist, not by the example.
- **Connecting is automatic.** The first time VS Code starts, Checklist Bridge finds Claude Code and connects itself, with no terminal and no command to press Enter on, then confirms it worked. If Claude Code isn't installed, it says so and links to the install page; it reconnects on its own once you install it. New: *Getting started* walkthrough, *Disconnect Claude Code*, and the `checklistBridge.autoConnect` and `checklistBridge.claudePath` settings.
- The **Claude checklists** sidebar shows whether Claude Code is connected, with a **Connect** button when it isn't.
- **Windows without a folder no longer mix up checklists.** They share one storage folder, so a second such window showed the first window's checklists and could overwrite its changes. Each checklist now belongs to one window; when that window closes or crashes, the next window takes it over.
- **Faster start with many screenshots.** Screenshots are no longer read into memory when VS Code starts; Claude's reads load them from disk when needed.
- Screenshots of a checklist that fails to load are no longer deleted.

## 0.4.5
- **Screenshots are stored as image files.** A checklist's own file now stays a few KB however many screenshots it has, so saving is instant, and the panel loads screenshots straight from disk instead of receiving them on every update. Checklists from earlier versions are converted automatically.
- Fixed a case where saving could stop for the rest of the session after a checklist was deleted.
- If one checklist's file stays locked, the others keep saving at normal speed.
- After a restart, two checklists with the same title both come back.
- Test dependencies are pinned with a lockfile, and the tests (131 checks) run on Linux, Windows and macOS.

## 0.4.4
- **Saving is more reliable on Windows.** If antivirus or the search indexer briefly locks a checklist file, the save is retried instead of dropped, and a change that can't be saved yet stays queued until it can.
- **No more stutter with screenshots.** Checklists are saved in the background instead of blocking VS Code while large screenshots are written.
- **No duplicate tabs after a restart.** If VS Code is still holding a checklist's tab, the extension doesn't open a second one.
- Tests now ship with the source: `npm test` runs 113 checks against the real extension, and GitHub runs them on every change.

## 0.4.3
- **Checklists survive reloads and restarts again.** VS Code closes every tab while a window shuts down, and those closes were being saved as "hidden", so checklists didn't come back. Now VS Code reopens the tabs that were open, and anything you hid yourself stays hidden.
- Changes are saved within a third of a second of the first edit (before, constant typing kept postponing the save), written safely, and saved once more when the window closes. Notes you were typing are saved when the panel loses focus.

## 0.4.2
- Fixed **Take back** running past the edge of an open shared task, and **Share answer** running off a question card, in narrow panels. Long status lines now wrap instead.
- An open shared task no longer shows its "not read yet" status twice, and has less empty space.

## 0.4.1
- **Safer Send now in the terminal.** Send now types into a terminal only while Claude is still running there. After you quit Claude, it copies the update for you instead of typing into your shell. Control characters are removed from what it types.
- Pressing Send now twice no longer sends the same update twice.
- One Send now button instead of two: it sits on the answer when that's the only thing waiting, otherwise in the bar below your tasks ("1 task and 1 answer not read yet").
- If VS Code is slow to answer, Claude no longer adds the same tasks or question to another window. It's told to check the checklist first.
- Chats that have ended are forgotten, and an answer is marked as read only when Claude actually receives it.

## 0.4.0
- **Questions you can answer later.** Claude asks decisions that can wait in a new **Decide** section, with options, details and its recommendation, instead of listing options in the chat. Pick one (or several), or write your own answer, then **Share answer**.
- **Send now.** Hand what you shared to Claude right away. It reaches Claude while it waits on the checklist, types into Claude's VS Code terminal, or pushes through Claude Code channels (*Start Claude with Send now*). In the idle Claude panel it becomes **Copy for chat**.
- Claude can now wait for your input (`checklist_wait`) instead of ending its turn; the panel shows when it's waiting.
- The instructions added by *Make every Claude Code chat use checklists* now cover questions too, and update themselves.

## 0.3.2
- One click makes every Claude Code chat on your computer use the checklist without being told: *Checklist Bridge: Make every Claude Code chat use checklists*. It adds a marked instruction to `~/.claude/CLAUDE.md` and allows the checklist tools in `~/.claude/settings.json`. *Undo Claude Code setup* reverses it.
- The README now leads with installing from the VS Code Marketplace.

## 0.3.1
- Published on the VS Code Marketplace as `Akshat270.checklist-bridge`. The old `akshat.checklist-bridge` copy removes itself.

## 0.3.0
- First public release.
- New icon and a README for new users, with screenshots and a one-click download link.

## 0.2.x
- Redesigned panel. The next task is pinned at the top, and urgent tasks jump ahead and turn it red. The progress bar counts only shared tasks. Tick several tasks and use **Share all**. Shared tasks move to a **Shared with Claude** section that shows which ones Claude has read.
- Self-updating from GitHub.
- Shorter placeholder in the note box.

## 0.2.0
- One checklist per Claude chat, opened in the VS Code window where that chat runs.
- Tasks don't block the chat. You tick a task, add a note or screenshots, and share it when ready. Claude reads only shared tasks.
- Claude can tag, group, reword and remove tasks.
- A sidebar to show, hide and close checklists.

## 0.1.0
- First version: a blocking checklist that sent the whole list to Claude when you saved it.
