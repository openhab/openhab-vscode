const assert = require('node:assert/strict')
const test = require('node:test')
const { extractVersionNotes, isPreReleaseVersion, validateReleaseContext } = require('./validate-release')

const manifest = { name: 'openhab', publisher: 'openhab', version: '1.2.3' }
const changelog =
    '## [Unreleased]\n\n## [1.2.3] - 2026-11-30\n\n### Added\n\n- Publish release artifacts.\n\n## [1.2.2]\n'

test('extracts non-empty release notes for the exact version', () => {
    assert.equal(extractVersionNotes(changelog, '1.2.3'), '### Added\n\n- Publish release artifacts.')
})

test('rejects a missing or empty changelog version section', () => {
    assert.throws(() => extractVersionNotes(changelog, '1.2.4'), /must contain a release section/)
    assert.throws(() => extractVersionNotes('## [1.2.3]\n\n## [1.2.2]\n', '1.2.3'), /is empty/)
})

test('validates tag, package version, and release notes together', () => {
    const release = validateReleaseContext({
        eventName: 'push',
        refType: 'tag',
        refName: 'v1.2.3',
        inputVersion: '',
        manifest,
        changelog,
    })
    assert.equal(release.version, '1.2.3')
    assert.equal(release.tag, 'v1.2.3')
    assert.equal(release.preRelease, false)
    assert.match(release.releaseNotes, /Publish release artifacts/)
})

test('selects prerelease channel from odd minor versions and stable from even minor versions', () => {
    assert.equal(isPreReleaseVersion('1.1.1'), true)
    assert.equal(isPreReleaseVersion('1.2.1'), false)

    const release = validateReleaseContext({
        eventName: 'push',
        refType: 'tag',
        refName: 'v1.1.1',
        inputVersion: '',
        manifest: { ...manifest, version: '1.1.1' },
        changelog: '## [1.1.1] - 2026-06-05\n\n### Added\n\n- Marketplace prerelease validation.\n',
    })
    assert.equal(release.preRelease, true)
})

test('rejects SemVer prerelease suffixes and metadata', () => {
    assert.throws(() => isPreReleaseVersion('1.1.1-beta.1'), /numeric major\.minor\.patch/)
    assert.throws(() => isPreReleaseVersion('1.1.1+build.1'), /numeric major\.minor\.patch/)
})

test('marks odd-minor manual verification builds as prereleases', () => {
    const release = validateReleaseContext({
        eventName: 'workflow_dispatch',
        refType: 'branch',
        refName: 'main',
        inputVersion: '1.1.1',
        manifest: { ...manifest, version: '1.1.1' },
        changelog,
    })
    assert.equal(release.preRelease, true)
})

test('rejects version and publisher mismatches', () => {
    assert.throws(
        () =>
            validateReleaseContext({
                eventName: 'push',
                refType: 'tag',
                refName: 'v1.2.4',
                inputVersion: '',
                manifest,
                changelog,
            }),
        /does not match package.json/
    )
    assert.throws(
        () =>
            validateReleaseContext({
                eventName: 'workflow_dispatch',
                refType: 'branch',
                refName: 'main',
                inputVersion: '1.2.3',
                manifest: { ...manifest, publisher: 'other' },
                changelog,
            }),
        /must identify the openhab.openhab/
    )
    assert.throws(
        () =>
            validateReleaseContext({
                eventName: 'workflow_dispatch',
                refType: 'branch',
                refName: 'feature',
                inputVersion: '1.2.3',
                manifest,
                changelog,
            }),
        /only be dispatched from main/
    )
})

test('dispatch verification requires the selected version to match package.json', () => {
    assert.throws(
        () =>
            validateReleaseContext({
                eventName: 'workflow_dispatch',
                refType: 'branch',
                refName: 'main',
                inputVersion: '1.2.4',
                manifest,
                changelog,
            }),
        /does not match package.json/
    )
})
