const assert = require('node:assert/strict')
const test = require('node:test')
const fs = require('node:fs')
const path = require('node:path')
const { extractVersionNotes, isPreReleaseVersion, validateReleaseContext } = require('./validate-release')

const manifest = { name: 'openhab', publisher: 'openhab', version: '1.2.3' }
const changelog =
    '## [Unreleased]\n\n## [1.2.3] - 2026-11-30\n\n### Added\n\n- Publish release artifacts.\n\n## [1.2.2]\n'

test('extracts non-empty release notes for the exact version', () => {
    assert.equal(extractVersionNotes(changelog, '1.2.3'), '### Added\n\n- Publish release artifacts.')
    assert.equal(extractVersionNotes('## [1.2.3]\r\n\r\n- Fix.\r\n', '1.2.3'), '- Fix.')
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
    assert.equal(isPreReleaseVersion('1.2.0'), false)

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
        inputMode: 'verify',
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
                inputMode: 'verify',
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
                inputMode: 'verify',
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
                inputMode: 'verify',
                manifest,
                changelog,
            }),
        /does not match package.json/
    )
})

test('allows tag-free manual publication only for a matching prerelease with notes on main', () => {
    const input = {
        eventName: 'workflow_dispatch',
        refType: 'branch',
        refName: 'main',
        inputVersion: '1.1.2',
        inputMode: 'publish_prerelease',
        manifest: { ...manifest, version: '1.1.2' },
        changelog: '## [1.1.2]\n\n- Canary release.\n',
    }
    const release = validateReleaseContext(input)
    assert.equal(release.tag, '')
    assert.equal(release.preRelease, true)
    assert.equal(release.releaseNotes, '- Canary release.')
    assert.throws(() => validateReleaseContext({ ...input, refName: 'feature' }), /only be dispatched from main/)
    assert.throws(() => validateReleaseContext({ ...input, refType: 'tag' }), /only be dispatched from main/)
    assert.throws(() => validateReleaseContext({ ...input, inputVersion: '1.1.3' }), /does not match/)
    assert.throws(() => validateReleaseContext({ ...input, inputMode: 'publish' }), /mode must be/)
    assert.throws(() => validateReleaseContext({ ...input, changelog: '## [1.1.2]\n' }), /is empty/)
    assert.throws(
        () =>
            validateReleaseContext({
                ...input,
                manifest,
                inputVersion: manifest.version,
                changelog,
            }),
        /limited to odd-minor prereleases/
    )
})

test('manual publication is isolated from tag and GitHub Release jobs', () => {
    const workflow = fs.readFileSync(path.join(__dirname, '../.github/workflows/publish.yml'), 'utf8')
    const job = (name) => {
        const match = new RegExp(`^    ${name}:\\r?\\n([\\s\\S]*?)(?=^    [\\w-]+:|$(?![\\s\\S]))`, 'm').exec(workflow)
        assert.ok(match, `Missing ${name} job`)
        return match[1]
    }

    for (const name of ['prepare-github-release', 'publish-marketplace', 'publish-github-release']) {
        assert.match(
            job(name),
            /if: \$\{\{ github\.event_name == 'push' && startsWith\(github\.ref, 'refs\/tags\/v'\) \}\}/
        )
    }
    const manual = job('publish-prerelease-without-tag')
    assert.match(manual, /github\.event_name == 'workflow_dispatch'/)
    assert.match(manual, /github\.ref == 'refs\/heads\/main'/)
    assert.match(manual, /inputs\.mode == 'publish_prerelease'/)
    assert.match(manual, /environment: prerelease/)
    assert.doesNotMatch(manual, /gh release|git tag|repos\/\$GITHUB_REPOSITORY\/releases/)
    assert.match(workflow, /default: verify/)
})
