# Agent instructions

## JavaScript and TypeScript headers

- Start JavaScript and TypeScript source files with the openHAB EPL-2.0 license header: copyright notice, NOTICE reference, license availability text, and `SPDX-License-Identifier: EPL-2.0`.
- Document each class and TypeScript interface immediately before its declaration with a JSDoc description and one or more `@author Name - contribution` entries. The first author entry must be `@author Name - Initial contribution` (an issue reference may follow).
- When changing a class or interface, append a new author entry describing the change; preserve existing entries.
- Run `npm run lint` to check the file and declaration headers.

For every code, configuration, or operational change, review the documentation that describes the affected behavior and update it in the same change when needed. Keep the canonical guide and related instructions consistent; distinguish verified live configuration from proposed or unverified changes. If no documentation update is needed, say why in the handoff.

Before changing extension versions, changelog release sections, or publishing workflows, read [the release workflow guide](docs/release-workflow.md) and follow Microsoft’s linked VS Code guidance.

- Use numeric `MAJOR.MINOR.PATCH` versions only; do not add SemVer prerelease suffixes.
- An odd minor number selects the prerelease channel; an even minor number selects stable. Keep channel detection, VSIX metadata, and the `vsce --pre-release` flag consistent.
- Prereleases require maintainer approval but permit self-review; stable releases require another maintainer's approval. Keep the separate environments, Marketplace policies, and release guide aligned.
- Keep the root `package.json` and `package-lock.json` versions identical.
- Do not push release tags, enable Marketplace publishing, alter production-environment protections, or bypass approvals unless the user explicitly requests that action.
