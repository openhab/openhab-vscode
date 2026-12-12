# Agent instructions

Before changing extension versions, changelog release sections, or publishing workflows, read [the release workflow guide](docs/release-workflow.md) and follow Microsoft’s linked VS Code guidance.

- Use numeric `MAJOR.MINOR.PATCH` versions only; do not add SemVer prerelease suffixes.
- An odd minor number selects the prerelease channel; an even minor number selects stable. Keep channel detection, VSIX metadata, and the `vsce --pre-release` flag consistent.
- Keep the root `package.json` and `package-lock.json` versions identical.
- Do not push release tags, enable Marketplace publishing, alter production-environment protections, or bypass approvals unless the user explicitly requests that action.
