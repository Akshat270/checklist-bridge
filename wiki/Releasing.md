# Releasing

For the maintainer. **Don't release unless the owner asks.** A normal pull request doesn't change the version, `latest.json` or `releases/`.

Pushing `latest.json` to `main` ships the update: every GitHub-installed copy updates itself from it.

## Steps

1. Bump `version` in `package.json` and in both places at the top of `package-lock.json`.
2. In `CHANGELOG.md`, rename `## Unreleased` to `## <version>`.
3. Run:
   ```
   python3 scripts/release.py "one-line note"
   ```
   It builds the extension, writes `releases/checklist-bridge-<version>.vsix`, points the README's download link at it, and updates `latest.json` with the SHA-256.
4. Run `npm test`. Then commit everything with the message `Release <version>: …` and merge to `main`.
5. Upload the `.vsix` to the Marketplace by hand at marketplace.visualstudio.com/manage. The `publish.yml` workflow only publishes if a `VSCE_PAT` secret exists.

## The mod

The mod's version is in `mod/.claude-plugin/plugin.json`. People get the mod from `main` through `.claude-plugin/marketplace.json`, so it needs no separate release step. Check it with:

```
claude plugin validate mod
claude plugin test mod
```

## Checks

Tests run on Ubuntu, Windows and macOS (`.github/workflows/test.yml`). The panel tests run on Linux only. If a run fails, the failures show as annotations on it.
