#!/usr/bin/env bash
# Copies the pages in wiki/ to the GitHub wiki, so the wiki matches the repo.
# Pages deleted from wiki/ are deleted from the wiki too.
#
#   WIKI_URL    git URL of the wiki repo (https://github.com/<owner>/<repo>.wiki.git)
#   WIKI_TOKEN  optional: a token that may push to it (the workflow passes GITHUB_TOKEN)
#   WIKI_FROM   optional: text for the commit message (the workflow passes the commit)
#
# Run it from anywhere in the repo.
set -euo pipefail

src="$(cd "$(dirname "${BASH_SOURCE[0]}")/../wiki" && pwd)"
: "${WIKI_URL:?Set WIKI_URL to the wiki repo, for example https://github.com/OWNER/REPO.wiki.git}"

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

git_auth=()
if [ -n "${WIKI_TOKEN:-}" ]; then
  header="$(printf 'x-access-token:%s' "$WIKI_TOKEN" | base64 | tr -d '\n')"
  echo "::add-mask::$header"
  git_auth=(-c "http.extraheader=Authorization: Basic $header")
fi

if ! git "${git_auth[@]}" clone --quiet "$WIKI_URL" "$work/wiki"; then
  echo "Could not open the wiki. If this repo's wiki has no pages yet, create the first page" >&2
  echo "once on the repo's Wiki tab (any text), then run this again." >&2
  exit 1
fi

# Mirror wiki/ into the clone, keeping the clone's own .git folder.
find "$work/wiki" -mindepth 1 -maxdepth 1 -not -name .git -exec rm -rf {} +
cp -R "$src"/. "$work/wiki"/

cd "$work/wiki"
git add -A
if git diff --cached --quiet; then
  echo "The wiki is already up to date."
  exit 0
fi

git -c user.name="github-actions[bot]" \
    -c user.email="41898282+github-actions[bot]@users.noreply.github.com" \
    commit --quiet -m "Sync wiki from the repository${WIKI_FROM:+ ($WIKI_FROM)}"
branch="$(git rev-parse --abbrev-ref HEAD)"
git "${git_auth[@]}" push --quiet origin "HEAD:$branch"
echo "Wiki updated."
