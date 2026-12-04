# GitHub release workflow

The `Publish` workflow creates a VSIX and checksum once, then publishes that exact package to the Visual Studio Marketplace and attaches it to a GitHub Release.

## Verification without publishing

Run the workflow manually on `main` and enter the current `package.json` version. A manual run builds and validates the package, then exchanges a GitHub OIDC token for a short-lived Marketplace credential. The credential is discarded; this path does not call the publish or release APIs.

## Releasing

1. Add a non-empty `CHANGELOG.md` section for the exact version in `package.json`.
2. Push a `v<version>` tag that points at the intended commit. The workflow rejects tag/package version mismatches, invalid publisher metadata, missing changelog entries, and tags that do not point at the triggering commit.
3. Semantic prerelease versions (for example, `1.0.1-alpha.4`) are packaged and published with VS Code's Marketplace prerelease flag and marked as GitHub prereleases. Stable versions use the stable Marketplace channel.
4. Configure the `production` GitHub environment with the repository's required reviewer and deployment branch/tag restrictions. Then set the repository variable `MARKETPLACE_PUBLISH_ENABLED` to `true`. Tag releases fail closed until this variable is explicitly enabled. Both OIDC jobs use the environment; the publishing job has only `contents: read` and `id-token: write`.
5. The workflow builds and validates one VSIX, records its SHA-256 checksum and provenance, and uploads them as an immutable workflow artifact.
6. It creates a draft GitHub Release containing those exact artifacts, publishes the VSIX with Marketplace OIDC, then publishes the GitHub Release. Release creation uses a separate `contents: write` job without OIDC permission.

## Failure and retry

If publishing fails, the draft GitHub Release remains unpublished. Rerun the same failed workflow run after correcting the cause. A retry verifies that the draft belongs to that run and that its checksum matches the newly built VSIX, then re-uploads the same artifacts to repair any partial draft upload. It skips Marketplace publishing only when the previous workflow attempt reports a successful publish job; otherwise it retries the publish normally. A different package or unrelated draft fails closed. If Marketplace publishing succeeded but finalizing the GitHub Release failed, rerunning the same workflow safely skips the already-published version and retries release finalization. If Marketplace accepted the package but the publish job ended unsuccessfully, stop and investigate the Marketplace version before attempting recovery. A new workflow run cannot reuse an existing release or draft.

Never rerun the workflow with a different tag or package version to recover a partially completed release. Investigate and reconcile the existing draft and Marketplace version first.
