# Commands and settings

## VS Code commands

Open the Command Palette and type *Checklist Bridge*.

| Command | Does |
|---|---|
| **Getting started** | Opens the walkthrough |
| **Open an example checklist** | Shows the panel without Claude |
| **Connect Claude Code** | Connects Claude Code to the extension (runs `claude mcp add` for you) |
| **Disconnect Claude Code** | Removes the connection. It stays removed until you click **Connect** again |
| **Copy Claude Code setup command** | Copies the connect command so you can paste it into a terminal |
| **Make every Claude Code chat use checklists** | Adds the instruction and permission to your Claude files. See [Getting started](Getting-Started#make-every-chat-use-checklists-optional) |
| **Undo Claude Code setup** | Removes them again |
| **Start Claude with Send now** | Starts Claude with channels, so Send now works while Claude is idle. See [Send now](Send-Now) |
| **Connect to a chat…** | Gives a checklist to another running chat |
| **Show a checklist…** | Picks a checklist to show |
| **Show all checklists** / **Hide all checklists** | |
| **Show** / **Hide** / **Close checklist** / **Show or hide checklist** | |
| **Use the Claude Code mod instead** | Hands your checklists to the mod |
| **Use this extension instead of the Claude Code mod** | Takes them back |
| **Check for updates** | Checks for a new version now |

*View > Output > Checklist Bridge* shows what the extension is doing: its version, which window each chat picked and why.

## Settings

| Setting | Default | Does |
|---|---|---|
| `checklistBridge.autoUpdate` | `true` | Installs new versions automatically from the update repo, then offers a reload |
| `checklistBridge.updateRepo` | `Akshat270/checklist-bridge` | The public GitHub repo (owner/name) whose `main` branch has `latest.json` and the `.vsix` files |
| `checklistBridge.autoConnect` | `true` | Connects Claude Code to your checklists when VS Code starts |
| `checklistBridge.claudePath` | empty | Full path to the `claude` command, if the extension can't find it |

These four are read **only from your user settings**, never from a project's `.vscode/settings.json`. A project can't redirect your updates or make VS Code run a program.

## Mod settings

In Claude Code, type `/config`:

- **Colors**: `dark` or `light`. Match your terminal.

See [The Claude Code mod](Claude-Code-Mod) for its commands and keys.
