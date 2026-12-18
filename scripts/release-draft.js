const fs = require('node:fs')

function findRelease(pages, tag) {
    if (!Array.isArray(pages) || !pages.length || !pages.every(Array.isArray)) {
        throw new Error('Invalid paginated GitHub releases response.')
    }
    const matches = pages.flat().filter((release) => release.tag_name === tag)
    if (matches.length > 1) {
        throw new Error(`Multiple GitHub Releases match ${tag}.`)
    }
    return matches[0] || null
}

function validateDraft(release, expected, requireAllAssets = false) {
    if (
        !/^v(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/.test(expected.tag) ||
        expected.tag !== `v${expected.version}` ||
        !/^\d+$/.test(expected.runId) ||
        typeof expected.preRelease !== 'boolean' ||
        ![expected.vsixDigest, expected.checksumDigest, expected.provenanceDigest].every((digest) =>
            /^[a-f0-9]{64}$/.test(digest)
        )
    ) {
        throw new Error('Invalid expected release identity or artifact digests.')
    }
    const marker = `<!-- publish-run:${expected.runId} sha256:${expected.vsixDigest} -->`
    if (
        !release ||
        !Number.isSafeInteger(release.id) ||
        release.id <= 0 ||
        (expected.releaseId && String(release.id) !== expected.releaseId) ||
        release.tag_name !== expected.tag ||
        release.draft !== true ||
        release.prerelease !== expected.preRelease ||
        typeof release.body !== 'string' ||
        !release.body.includes(marker) ||
        !Array.isArray(release.assets)
    ) {
        throw new Error('GitHub Release is not the matching draft for this run, tag, channel and checksum.')
    }

    const expectedAssets = {
        [`openhab-${expected.version}.vsix`]: expected.vsixDigest,
        [`openhab-${expected.version}.vsix.sha256`]: expected.checksumDigest,
        [`openhab-${expected.version}.provenance.json`]: expected.provenanceDigest,
    }
    const missing = []
    for (const [name, digest] of Object.entries(expectedAssets)) {
        const matches = release.assets.filter((asset) => asset.name === name)
        if (matches.length > 1) {
            throw new Error(`Draft has duplicate ${name} assets.`)
        }
        if (matches.length === 0) {
            missing.push(name)
        } else if (matches[0].state !== 'uploaded' || matches[0].digest !== `sha256:${digest}`) {
            throw new Error(`Draft asset ${name} does not match the verified artifact.`)
        }
    }
    if (requireAllAssets && missing.length) {
        throw new Error(`Draft is missing assets: ${missing.join(', ')}.`)
    }
    return missing
}

function previousPublishStatus(pages, jobName = 'publish-marketplace') {
    if (!Array.isArray(pages) || !pages.length || !pages.every((page) => Array.isArray(page.jobs))) {
        throw new Error('Invalid previous workflow jobs response.')
    }
    const jobs = pages.flatMap((page) => page.jobs).filter((job) => job.name === jobName)
    if (!jobs.length || jobs.some((job) => !['success', 'skipped'].includes(job.conclusion))) {
        throw new Error('Previous Marketplace publication is uncertain; inspect Marketplace before retrying.')
    }
    return jobs.some((job) => job.conclusion === 'success') ? 'success' : 'skipped'
}

function main() {
    const [command, file] = process.argv.slice(2)
    const input = JSON.parse(fs.readFileSync(file, 'utf8'))
    if (command === 'find') {
        console.log(JSON.stringify(findRelease(input, process.env.RELEASE_TAG)))
    } else if (command === 'previous-status') {
        console.log(previousPublishStatus(input, process.env.PUBLISH_JOB_NAME || undefined))
    } else if (command === 'validate') {
        if (!['true', 'false'].includes(process.env.RELEASE_PRE_RELEASE)) {
            throw new Error('RELEASE_PRE_RELEASE must be true or false.')
        }
        const missing = validateDraft(
            input,
            {
                tag: process.env.RELEASE_TAG,
                version: process.env.RELEASE_VERSION,
                runId: process.env.RUN_ID,
                releaseId: process.env.RELEASE_ID,
                preRelease: process.env.RELEASE_PRE_RELEASE === 'true',
                vsixDigest: process.env.VSIX_SHA256,
                checksumDigest: process.env.CHECKSUM_SHA256,
                provenanceDigest: process.env.PROVENANCE_SHA256,
            },
            process.env.REQUIRE_ALL_ASSETS === 'true'
        )
        if (missing.length) {
            console.log(missing.join('\n'))
        }
    } else {
        throw new Error(`Unknown release-draft command: ${command}`)
    }
}

if (require.main === module) {
    try {
        main()
    } catch (error) {
        console.error(error.message)
        process.exitCode = 1
    }
}

module.exports = { findRelease, validateDraft, previousPublishStatus }
