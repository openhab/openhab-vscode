const fs = require('node:fs')
const path = require('node:path')
const { execFileSync } = require('node:child_process')

const VERSION_PATTERN = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/

function isPreReleaseVersion(version) {
    const match = VERSION_PATTERN.exec(version)
    if (!match) {
        throw new Error(`Extension versions must use numeric major.minor.patch: ${version}`)
    }

    return Number(match[2].slice(-1)) % 2 === 1
}

function extractVersionNotes(changelog, version) {
    const escapedVersion = version.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const heading = new RegExp(`^## \\[${escapedVersion}\\](?:[ \\t]+-.*)?[ \\t]*\\r?$`, 'm')
    const match = heading.exec(changelog)
    if (!match) {
        throw new Error(`CHANGELOG.md must contain a release section for ${version}.`)
    }

    const start = match.index + match[0].length
    const nextHeading = /^## /gm
    nextHeading.lastIndex = start
    const next = nextHeading.exec(changelog)
    const notes = changelog.slice(start, next ? next.index : changelog.length).trim()
    if (!notes || !notes.split('\n').some((line) => line.trim() && !line.startsWith('### '))) {
        throw new Error(`CHANGELOG.md release section for ${version} is empty.`)
    }
    return notes
}

function validateReleaseContext({ eventName, refType, refName, inputVersion, inputMode, manifest, changelog }) {
    if (manifest.publisher !== 'openhab' || manifest.name !== 'openhab') {
        throw new Error('package.json must identify the openhab.openhab extension.')
    }
    if (!VERSION_PATTERN.test(manifest.version)) {
        throw new Error(`package.json must use a numeric major.minor.patch extension version: ${manifest.version}`)
    }
    const preRelease = isPreReleaseVersion(manifest.version)

    if (eventName === 'workflow_dispatch') {
        if (refType !== 'branch' || refName !== 'main') {
            throw new Error('Manual release workflows can only be dispatched from main.')
        }
        if (inputVersion !== manifest.version) {
            throw new Error(
                `Requested version ${inputVersion} does not match package.json version ${manifest.version}.`
            )
        }
        if (!['verify', 'publish_prerelease'].includes(inputMode)) {
            throw new Error('Manual release mode must be verify or publish_prerelease.')
        }
        if (inputMode === 'publish_prerelease' && !preRelease) {
            throw new Error('Tag-free publication is limited to odd-minor prereleases.')
        }
        return {
            version: manifest.version,
            tag: '',
            preRelease,
            releaseNotes: inputMode === 'publish_prerelease' ? extractVersionNotes(changelog, manifest.version) : '',
        }
    }

    if (
        eventName !== 'push' ||
        refType !== 'tag' ||
        !refName.startsWith('v') ||
        !VERSION_PATTERN.test(refName.slice(1))
    ) {
        throw new Error('Marketplace releases must be triggered by a v-prefixed numeric version tag.')
    }

    const tagVersion = refName.slice(1)
    if (tagVersion !== manifest.version) {
        throw new Error(`Release tag ${refName} does not match package.json version ${manifest.version}.`)
    }

    return {
        version: manifest.version,
        tag: refName,
        preRelease,
        releaseNotes: extractVersionNotes(changelog, manifest.version),
    }
}

function main() {
    const manifest = JSON.parse(fs.readFileSync('package.json', 'utf8'))
    const changelog = fs.readFileSync('CHANGELOG.md', 'utf8')
    const release = validateReleaseContext({
        eventName: process.env.GITHUB_EVENT_NAME,
        refType: process.env.GITHUB_REF_TYPE,
        refName: process.env.GITHUB_REF_NAME,
        inputVersion: process.env.INPUT_VERSION,
        inputMode: process.env.INPUT_MODE,
        manifest,
        changelog,
    })

    if (release.tag) {
        const tagCommit = execFileSync('git', ['rev-parse', `refs/tags/${release.tag}^{commit}`], {
            encoding: 'utf8',
        }).trim()
        if (tagCommit !== process.env.GITHUB_SHA) {
            throw new Error(`Tag ${release.tag} does not resolve to the triggering commit.`)
        }
    }

    const notesPath = path.join(process.env.RUNNER_TEMP, 'release-notes.md')
    fs.writeFileSync(notesPath, release.releaseNotes ? `${release.releaseNotes}\n` : '')
    fs.appendFileSync(
        process.env.GITHUB_OUTPUT,
        `version=${release.version}\ntag=${release.tag}\npre_release=${release.preRelease}\nrelease_notes=${notesPath}\n`
    )
}

if (require.main === module) {
    try {
        main()
    } catch (error) {
        console.error(error.message)
        process.exitCode = 1
    }
}

module.exports = { extractVersionNotes, isPreReleaseVersion, validateReleaseContext }
