# Marketplace release workflow

This guide is for maintainers of the `openhab.openhab` VS Code extension. It covers the GitHub Actions and Visual Studio Marketplace setup, non-publishing verification, and publishing prerelease and stable versions. Contributors can propose release changes through the normal [contribution process](../CONTRIBUTING.md); publisher, repository and environment administration require authorized maintainers.

**A prerelease is a real public Marketplace publication, not a private test.** Merging a pull request into `main` does not publish. The [Publish workflow](../.github/workflows/publish.yml) supports non-publishing manual verification, a protected tag-free manual prerelease, and the existing tag-triggered release path. The tag-free path does not create a tag or GitHub Release; tag-triggered runs prepare a draft and finalize it only after Marketplace publication succeeds.

**Deployment status:** The separate `prerelease` environment and Marketplace policy are configured, and the merged workflow successfully exchanged an OIDC token in [run 50406542575](https://github.com/openhab/openhab-vscode/actions/runs/50406542575). This was not a publication. The tag-free publishing path in this guide is proposed until its workflow changes are merged; it has not yet been verified by a live publication. The temporary `main` branch rule used for the OIDC check was removed. Check live settings before releasing.

## Prerequisites and security

- Coordinate releases and recovery in the relevant issues. Obtain access from the GitHub repository administrators and the [Marketplace `openhab` publisher](https://marketplace.visualstudio.com/manage/publishers/openhab) owners. A 403 on the publisher management page may mean that the signed-in Microsoft account lacks access; it does not by itself diagnose a workflow's OIDC failure.
- Use a supported Node.js version for development; the publishing workflow uses Node.js 22 and `@vscode/vsce` 4.1.1. Microsoft's [Trusted Publishing guidance](https://code.visualstudio.com/api/working-with-extensions/publishing-extension#secure-automated-publishing-to-visual-studio-marketplace) requires `vsce` 4.0.0 or later and Node.js 22 or later.
- Never put PATs, OIDC tokens, Marketplace credentials, signing keys or private account details in the repository, issues, logs or pull requests. The GitHub workflow uses short-lived OIDC credentials, not a stored Marketplace PAT.
- Preserve the `production` environment's independent reviewer and deployment-ref restrictions. Prereleases use a separate `prerelease` environment, where a maintainer may approve their own run. Do not bypass approvals or change release protections without maintainer authorization. GitHub evaluates restrictions against the run's actual branch or tag, and branch and tag patterns are separate.
- **Before pushing any test or release tag, inspect the live legacy Azure DevOps release pipeline and coordinate with its owners.** The checked-in [legacy pipeline](../.azure-pipelines/release-pipeline.yml) includes all tags and invokes a GitHub Release helper that does not set a prerelease flag. If active, it could race the GitHub workflow or create a stable GitHub Release for a prerelease tag. Resolve that risk through an approved plan; this guide does not authorize disabling or retiring Azure. Keep the legacy publication path available until the stable cutover has been verified, as tracked in [#393](https://github.com/openhab/openhab-vscode/issues/393).

    The Azure `Release and Publish` pipeline was triggered by `v1.1.1` on 2026-12-12; [that run](https://dev.azure.com/openhab/vscode-openhab/_build/results?buildId=676) failed before execution because its agent image label was unavailable. This is not a guarantee that future runs cannot execute. Check the pipeline's current trigger and execution state before each tag.

## Configure GitHub Actions

A repository administrator should review the existing configuration before changing it:

1. In GitHub **Settings > Environments**, configure the `production` environment. Require the maintainer reviewer team, prevent self-review and disable administrator bypass; preserve any additional project protections. Under **Deployment branches and tags**, allow the approved release tag pattern (currently `v*`) as a **tag** rule. Review all other workflows that can use this environment; do not weaken existing protections.
2. Configure a separate `prerelease` environment. Require the maintainer reviewer team, allow self-review, disable administrator bypass, and restrict deployment tags to `v*.*[13579].*`. For a tag-free canary, an administrator must authorize and add `main` as a separate **branch** rule after reviewing branch protections and every workflow that can access the environment. This permits any eligible `main` deployment to request approval, not just verification. Remove the rule when no longer needed. Keep the stable `production` environment independent-review requirement and its `v*` tag rule. GitHub can create a missing environment without protection, so verify `prerelease` before running the workflow.
3. In **Settings > Secrets and variables > Actions > Variables**, configure the **repository** variable `MARKETPLACE_PUBLISH_ENABLED`. Leave it unset or `false` until maintainers authorize publication; both publishing paths require exactly `true`. It is read by a job without an environment, so an environment-only variable is not sufficient. The variable has been enabled; before each release, verify its current value rather than assuming it is disabled.
4. Confirm the workflow uses `contents: read` and `id-token: write` in its OIDC jobs. The manual publishing job also needs `actions: read` to inspect prior attempts. GitHub Release preparation and finalization use separate jobs with `contents: write`. Do not add a PAT or extra write permissions to the publishing jobs.

See GitHub's [environment configuration](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments) and [deployment protection rules](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments).

## Configure Marketplace Trusted Publishing

An owner of the `openhab` publisher should sign in to [Marketplace publisher management](https://marketplace.visualstudio.com/manage/publishers/openhab), open **Trusted Publishing**, and inspect existing policies before creating or changing one. For this workflow the policy must use the following exact, non-secret identity:

| Field            | Value                                                 |
| ---------------- | ----------------------------------------------------- |
| Provider         | GitHub Actions                                        |
| Repository owner | `openhab`                                             |
| Repository       | `openhab-vscode`                                      |
| Workflow         | `publish.yml`                                         |
| Environment      | `production` for stable; `prerelease` for prereleases |

Create a separate policy for each environment, after configuring its GitHub protections. Use a descriptive policy name. Confirm that each policy is active and that the GitHub repository and environment identity are correct. Creating a policy permits the matching workflow to request Marketplace credentials; it does not itself publish an extension. Do not replace an existing policy without understanding its use. A successful exchange for each environment, rather than policy presence alone, verifies its setup.

This GitHub Actions route uses Marketplace Trusted Publishing. It does not require an Azure DevOps PAT, a new Azure service connection, or a managed identity. The separate legacy Azure pipeline and its existing credentials are outside this setup; do not disclose or retire them as part of the migration.

## Versioning and channels

Microsoft requires numeric `MAJOR.MINOR.PATCH` extension versions; suffixes such as `-beta.1` and build metadata are not supported. See [VS Code prerelease extensions](https://code.visualstudio.com/api/working-with-extensions/publishing-extension#pre-release-extensions).

| Minor version | Channel    | Workflow behavior                                                                    |
| ------------- | ---------- | ------------------------------------------------------------------------------------ |
| Odd           | Prerelease | Packages and publishes with `--pre-release`; tagged GitHub Releases are prereleases. |
| Even          | Stable     | Packages and publishes without `--pre-release`; creates a stable GitHub Release.     |

The root `package.json` and `package-lock.json` must have the same version, and `CHANGELOG.md` needs a non-empty matching version section. Choose an unused numeric version and tag after checking Marketplace **and** GitHub, including drafts. Before creating a draft, the workflow also rejects versions present in the public Marketplace version list and stops if that query fails. This public query cannot prove that a hidden or deleted version is reusable, and it cannot prevent another publisher from racing the check; an authorized publisher must still inspect Marketplace before release. Marketplace versions must not be reused, even across channels. VS Code prefers the highest available version, so choose a stable version higher than the tested prerelease if prerelease users should receive the stable update.

For the planned cutover, `1.1.1` was the intended odd-minor canary and `1.2.0` the selected even-minor stable target. **The `v1.1.1` tag and draft already exist** and use the old workflow. Do not move or reuse that tag, overwrite the draft, or assume a merge updates its workflow. The proposed replacement is the tag-free numeric prerelease `1.1.2`; coordinate in [#392](https://github.com/openhab/openhab-vscode/issues/392). Preserve the historical `v1.0.1-beta.1` tag and draft as well.

The legacy Azure pipeline YAML excludes `v1.1.2` from its tag trigger, while retaining the other tag triggers. This alone does not establish that the pipeline will stay idle: an Azure-side trigger override or a matching branch filter could still start it. Before tagging, an Azure pipeline administrator must verify the live settings and resolve any remaining risk. Do not assume the previous agent-image failure prevents publication.

## Verify OIDC without publishing

1. Ensure the intended version in the root manifest is on upstream `main`, the corresponding Trusted Publishing policy is active, and its environment permits the `main` branch as described above. Odd-minor versions use `prerelease`; even-minor versions use `production`.
2. In GitHub **Actions > Publish > Run workflow**, select `main`, enter the exact `package.json` version, and select `verify` (the default). This mode builds and validates the package, then exchanges an OIDC token and discards the resulting credential. It does not invoke Marketplace publication or GitHub Release APIs.
3. Obtain environment approval and check that `verify-trusted-publishing` reports a successful token exchange. A maintainer can approve their own prerelease verification; stable verification requires a different maintainer. Do not print or save tokens or credentials. Policy configuration alone is not evidence that the exchange succeeds.

The [production check](https://github.com/openhab/openhab-vscode/actions/runs/50242694027) succeeded after temporarily permitting `main` and self-review; both exceptions were removed. The separate [prerelease check](https://github.com/openhab/openhab-vscode/actions/runs/50406542575) also succeeded, and its temporary `main` branch rule was removed afterward. If verification is blocked or fails, stop and investigate before publishing.

## Publish a prerelease

1. Complete the setup and successful non-publishing verification above. Ensure the tag-free workflow has been merged and a repository administrator has authorized and added the `main` branch rule to `prerelease`. Confirm that the current Marketplace release state is understood.
2. Choose an unused version with an **odd** minor, update the root `package.json`, `package-lock.json` and `CHANGELOG.md`, and submit the changes for normal review. Verify the intended commit includes the reviewed publishing workflow and has passed the repository checks.
3. With maintainer authorization, confirm the `prerelease` reviewer and branch restrictions and that the repository publishing gate is `true`. In **Actions > Publish > Run workflow**, select `main`, enter the exact version, and explicitly select `publish_prerelease`. Do not create or push a tag for this canary.
4. Watch the manual **Publish** run. A maintainer, including the initiator, must approve protected jobs; there may be more than one approval. The workflow checks the version, channel, changelog and public Marketplace listing, builds one VSIX, and publishes that checked artifact using OIDC. It does not create a tag or call GitHub Release APIs. Download and preserve the VSIX, checksum, provenance and release notes from the successful run's `marketplace-<run id>-<attempt>` artifact before its 30-day retention expires.
5. In Marketplace, confirm publisher, extension, numeric version and **prerelease** channel. Verify the Marketplace signature, install the prerelease in a clean VS Code profile, and check basic activation. Record the run, artifact and results in the release issue. Tag and GitHub Release verification is deferred to [#404](https://github.com/openhab/openhab-vscode/issues/404).

## Publish a stable release

After the prerelease passes its checks and maintainers approve the cutover, use the existing tag-triggered path with a distinct unused version whose minor is **even** and the `production` environment. Before pushing any tag, resolve the legacy Azure trigger risk with its administrators. A different maintainer must approve each protected job. Update the root manifest, lockfile and changelog, obtain review, and tag the approved commit. Confirm that neither Marketplace nor GitHub marks it as a prerelease, and repeat signature, clean-install, activation and artifact checks. Choose a stable version higher than the canary when prerelease users should update to stable.

Do not retire the legacy Azure release path or its credentials until the stable release and cutover have been independently verified and maintainers authorize retirement.

## Failure, retry and recovery

- If Marketplace may have accepted a package but the publish job failed or was cancelled, **stop**. An authorized publisher must inspect Marketplace state before deciding on recovery. Do not assume a failed run means nothing was published.
- For tag-free runs, a previous successful or uncertain publishing attempt blocks a rerun; preserve the artifact from the actual successful attempt. Only a previous skipped publish is eligible to retry, after checking Marketplace. Full reruns rebuild and upload a new attempt-specific artifact; failed-jobs-only reruns cannot supply that new artifact. A separate new dispatch cannot infer a prior run's outcome, so maintainers must inspect Marketplace and coordinate recovery before starting one.
- Draft discovery lists all GitHub Releases, including drafts, rather than treating a release-by-tag 404 as proof that no release exists. A retry accepts only a matching draft from the same workflow run, tag, channel and VSIX checksum. Existing assets must have the expected SHA-256 digests; only missing assets are uploaded. Finalization checks the draft and assets again by release ID. A missing digest, ambiguous release, mismatched artifact or uncertain previous publication stops the workflow.
- Use a **full workflow rerun**, not a failed-jobs-only rerun: artifact names include the run attempt, so the build must run for that attempt. Rebuilt assets must match the existing draft exactly. If they differ, stop and agree on recovery rather than overwriting them.
- Do not create a second release to work around an uncertain result, silently choose a different tag or version, or remove or alter an existing tag or draft. Agree on any recovery plan with maintainers first.
- These safeguards apply only to runs whose tagged commit contains this workflow. Rerunning an older tag uses its original workflow, not the current default branch. The existing `v1.1.1` draft and tag require a reviewed recovery plan; merging a fix does not make that run safe to retry.

## Troubleshooting

| Symptom                                              | Action                                                                                                                                                                                                   |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Manual run is rejected before the OIDC job           | Check the selected environment's branch rule and required reviewer; do not bypass protections.                                                                                                           |
| Marketplace token exchange returns 401               | Have a publisher owner inspect the exact Trusted Publishing policy and GitHub environment identity. A policy mismatch is possible but the status alone does not establish the cause. Never share tokens. |
| Publisher management page returns 403                | Confirm that the signed-in Microsoft account has publisher access with an owner.                                                                                                                         |
| Draft release exists but release-by-tag returns 404  | Do not create another draft. Inspect the authenticated release listing and exact draft ID, channel, run marker and assets.                                                                               |
| Marketplace succeeded but GitHub finalization failed | Preserve the tag and draft; verify Marketplace and artifact state before any recovery.                                                                                                                   |
