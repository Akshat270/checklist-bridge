# Contributing

Issues and pull requests are welcome. The full guide is [CONTRIBUTING.md](https://github.com/Akshat270/checklist-bridge/blob/main/CONTRIBUTING.md). [CLAUDE.md](https://github.com/Akshat270/checklist-bridge/blob/main/CLAUDE.md) explains how the code fits together. It's written for Claude Code, but it's the best guide for people too.

## Set up

You need Node.js 20 or newer and VS Code.

```
git clone https://github.com/Akshat270/checklist-bridge
cd checklist-bridge
npm ci
npm run build
npm test
```

Always run `npm run build` before `npm test`. The tests run the compiled `dist/extension.js`, not the TypeScript.

The panel tests need a browser: `npx playwright install chromium`. Without it they're skipped.

To run one suite: `node test/run.js reload` (a file-name prefix).

To try your build without touching your installed extension or Claude Code settings, run `scripts/dev-window.sh` (macOS, Linux) or `scripts/dev-window.ps1` (Windows). Or open the folder and press **F5**.

## Making a change

1. Branch from `main`. `main` is protected: changes go in through a pull request.
2. Keep each pull request to one change.
3. Add or update a test in `test/`. For a bug fix, check the test fails without the fix.
4. If users will notice the change, add a line under `## Unreleased` at the top of `CHANGELOG.md`, in plain words. Update `README.md` if behaviour, commands or settings changed.
5. Open a pull request. Tests run on Linux, Windows and macOS.

Don't change the version, `latest.json` or `releases/`. The maintainer does that when releasing.

## Where things are

| Where | What |
|---|---|
| `src/` | The extension, in TypeScript. Compiled to `dist/` |
| `src/model.ts` | Checklist data and Claude's tools |
| `src/connector.ts` | The connector Claude Code starts for each chat |
| `src/panels.ts`, `media/` | The panel |
| `mod/` | The Claude Code mod |
| `test/` | Test suites. `test/harness/` has a stand-in VS Code window and a fake `claude` |
| `docs/`, `media/walkthrough/` | Images for the README, and the walkthrough text |
| `PRODUCT.md`, `DESIGN.md` | Who it's for and the panel's visual rules. Read them before changing anything in `media/` |

## Rules that matter

- **It must work on Windows, macOS and Linux**, in the VS Code Claude panel and in the terminal.
- **Modules that don't import `vscode` stay that way.** They are tested directly in Node.
- **Settings that pick a program or an update source** are read only through `userSetting()`, never `getConfiguration().get()`.
- **Test-only hooks** work only when `CHECKLIST_BRIDGE_TEST=1`.
- **Tests never touch the real user's files.** Pass a temporary `HOME`, `USERPROFILE`, `CLAUDE_CONFIG_DIR` and `CHECKLIST_BRIDGE_HOME` to every child process.
- **Saving must not lose data.** Go through `Saver`. Don't write checklist files directly.
- **Item ids** (t1, q1) are never renumbered.
- **`model.ts` and `handover.ts` also run in the mod.** No Node imports in them. `npm run build` copies them to `mod/hooks/lib/`. Commit the copies and never edit them there.
- **Claude's instructions** live in `SERVER_INSTRUCTIONS` (`src/model.ts`) and `INSTRUCTIONS` (`src/claudeSetup.ts`). Keep them in step.

## Writing style

The README, changelog, walkthrough, messages shown in VS Code and commit messages use plain, short sentences for people who may not be developers. Say what happens and what to do. Avoid jargon and hype.

## Editing this wiki

The pages are in the `wiki/` folder of the repository, so they get reviewed like code. Change a page there and open a pull request. Don't edit the pages on the Wiki tab: the next sync writes over them.

When a change to `wiki/` reaches `main`, the **Sync wiki** workflow copies the folder to the GitHub wiki. A page you delete from `wiki/` is deleted from the wiki too. You can also run the workflow by hand from the Actions tab.

The page names are the file names, `_Sidebar.md` is the side menu and `_Footer.md` is the footer. Links between pages use the page name without `.md`, for example `[FAQ](FAQ)`.

The wiki must have one page before the first sync: open the Wiki tab and create any page once.
