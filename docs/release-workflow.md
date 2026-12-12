# Marketplace release workflow

The protected `Publish` workflow builds one VSIX, then publishes that exact artifact to the Visual Studio Marketplace and attaches it to a GitHub Release.

## Versioning and channels

Use numeric `MAJOR.MINOR.PATCH` versions only. Microsoft’s [VS Code prerelease guidance](https://code.visualstudio.com/api/working-with-extensions/publishing-extension#pre-release-extensions) says SemVer prerelease suffixes such as `-alpha.1` and `-beta.1` are unsupported. It recommends even minor numbers for stable releases and odd minor numbers for prereleases.

This repository follows that recommendation consistently:

- Even minor number: stable Marketplace channel; package and publish without `--pre-release`.
- Odd minor number: prerelease Marketplace channel; package and publish with `--pre-release`.
- The release validator derives the channel from the numeric minor component and rejects non-numeric versions. It also checks that the tag, manifest, publisher, and changelog agree.

The channel is separate from the version string. For example, `1.1.1` is a prerelease because its minor number is odd, and the workflow sets VS Code’s prerelease metadata with `--pre-release`.

### Version for the planned patch

Microsoft requires distinct numeric versions for prerelease and regular releases. VS Code updates extensions to the highest available version, so `1.0.1` would be lower than prerelease `1.1.1` and would not move opted-in users to stable. To test the pipeline for the planned patch-level reactivation after stable `1.0.0`, use `1.1.1` as the actual prerelease version (odd minor, patch `1`); the selected stable target is `1.2.0` (higher, even minor). If the stable Marketplace version must remain exactly `1.0.1`, pause and choose a different versioning policy before publishing; do not silently mix the two schemes.

Never reuse a Marketplace version. Stable and prerelease uploads must have distinct numeric versions.

## Verification without publishing

Manually dispatch `Publish` on upstream `main` with the current `package.json` version. This path builds and validates the VSIX, then exchanges a GitHub OIDC token for a short-lived Marketplace credential and discards it. It does not call Marketplace publish or GitHub Release APIs. The job still uses the protected `production` environment, whose deployment-ref rules must allow the selected ref; do not weaken reviewer protections to bypass this gate.

The latest verification attempt on 2026-12-12 built and validated the artifact but was rejected by the `production` environment because `main` is not an allowed deployment ref; the OIDC exchange was not reached. An earlier exchange returned HTTP 401. OIDC success is therefore not established, and opening or merging a PR does not change the environment policy.

## Releasing

1. Add a non-empty `CHANGELOG.md` section for the exact numeric version in `package.json`.
2. Push a `v<version>` tag at the intended commit. A tag is the only publishing trigger; merging to `main` does not publish.
3. The workflow rejects non-numeric versions, mismatched tags, invalid publisher metadata, missing changelog entries, and tags that do not point at the triggering commit. Odd minor versions are packaged and published with `--pre-release` and marked as GitHub prereleases; even minor versions use the stable channel.
4. Configure the `production` GitHub environment with the required reviewer and deployment branch/tag restrictions. Keep `MARKETPLACE_PUBLISH_ENABLED` unset or false until the protected publishing setup is ready; tag runs fail closed until it is explicitly set to `true`.
5. The workflow builds and validates one VSIX, records its SHA-256 checksum and provenance, and uploads them as an immutable artifact. The publishing job has only `contents: read` and `id-token: write`.
6. It prepares a matching draft GitHub Release, publishes the VSIX using Marketplace OIDC, then finalizes the GitHub Release. Release creation uses a separate `contents: write` job without OIDC permission.

## Failure and retry

Do not move or overwrite an existing tag or release. Do not retry under a different tag or version. If Marketplace may have accepted a package but the publish job failed, stop and verify Marketplace state before any retry.

The existing draft retry/finalization path has previously encountered a 404 from GitHub’s release-by-tag API even when the draft was visible through `gh release view`. Until that lookup behavior is verified as fixed, stop and inspect the exact draft, assets, and checksum before rerunning a failed release. Never create a second release to work around an uncertain result.
