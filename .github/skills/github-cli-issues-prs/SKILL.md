---
name: github-cli-issues-prs
description: Use the authenticated GitHub CLI to read and manage GitHub issues and pull requests.
---

# GitHub issues and pull requests

Use the authenticated `gh` CLI for GitHub issue and pull request operations. Do not open GitHub issue or pull request URLs in a browser to read or manage them.

Check authentication with `gh auth status`. If authentication is unavailable, ask the user to authenticate with `gh auth login`; do not attempt to interact through a browser instead.

## Issues

```sh
gh issue view <number>
gh issue list
gh issue create --title "Title" --body "Description"
gh issue edit <number> --title "Updated title" --body "Updated description"
gh issue close <number>
```

## Pull requests

```sh
gh pr view [<number>]
gh pr list
gh pr create --title "Title" --body "Description"
gh pr edit <number> --title "Updated title" --body "Updated description"
gh pr close <number>
```

Use `--repo OWNER/REPO` when operating outside the current repository. Preserve existing issue or pull request content when editing fields that the user did not ask to change. This skill documents the expected workflow; it does not enforce a browser-navigation block.
