const assert = require('node:assert/strict')
const test = require('node:test')
const { findRelease, validateDraft, previousPublishStatus } = require('./release-draft')

const expected = {
    tag: 'v1.1.1',
    version: '1.1.1',
    runId: '123',
    preRelease: true,
    vsixDigest: 'a'.repeat(64),
    checksumDigest: 'b'.repeat(64),
    provenanceDigest: 'c'.repeat(64),
}

function draft() {
    return {
        id: 42,
        tag_name: expected.tag,
        draft: true,
        prerelease: true,
        body: `Notes\n<!-- publish-run:${expected.runId} sha256:${expected.vsixDigest} -->`,
        assets: [
            { name: 'openhab-1.1.1.vsix', state: 'uploaded', digest: `sha256:${expected.vsixDigest}` },
            { name: 'openhab-1.1.1.vsix.sha256', state: 'uploaded', digest: `sha256:${expected.checksumDigest}` },
            { name: 'openhab-1.1.1.provenance.json', state: 'uploaded', digest: `sha256:${expected.provenanceDigest}` },
        ],
    }
}

test('finds an exact draft tag across pages and rejects ambiguous or invalid responses', () => {
    const release = draft()
    assert.equal(findRelease([[{ tag_name: 'v1.1.10' }], [release]], expected.tag), release)
    assert.equal(findRelease([[]], expected.tag), null)
    assert.throws(() => findRelease([[release], [release]], expected.tag), /Multiple GitHub Releases/)
    assert.throws(() => findRelease([{ message: 'Not Found' }], expected.tag), /Invalid paginated/)
    assert.throws(() => findRelease([], expected.tag), /Invalid paginated/)
})

test('accepts only the matching draft identity and channel', () => {
    const release = draft()
    assert.deepEqual(validateDraft(release, expected, true), [])
    for (const change of [
        { tag_name: 'v1.2.0' },
        { draft: false },
        { prerelease: false },
        { body: '<!-- publish-run:999 -->' },
        { id: null },
    ]) {
        assert.throws(() => validateDraft({ ...release, ...change }, expected), /matching draft/)
    }
    assert.throws(() => validateDraft(release, { ...expected, vsixDigest: 'bad' }), /Invalid expected/)
    assert.throws(() => validateDraft(release, { ...expected, releaseId: '43' }), /matching draft/)
})

test('retries upload only missing assets and reject differing or unverified assets', () => {
    const release = draft()
    release.assets.pop()
    assert.deepEqual(validateDraft(release, expected), ['openhab-1.1.1.provenance.json'])
    assert.throws(() => validateDraft(release, expected, true), /missing assets/)
    release.assets[0].digest = `sha256:${'d'.repeat(64)}`
    assert.throws(() => validateDraft(release, expected), /does not match/)
    release.assets[0].digest = null
    assert.throws(() => validateDraft(release, expected), /does not match/)
    release.assets[0].digest = `sha256:${expected.vsixDigest}`
    release.assets.push({ ...release.assets[0] })
    assert.throws(() => validateDraft(release, expected), /duplicate/)
})

test('retries distinguish successful, skipped and uncertain Marketplace publication', () => {
    const page = (conclusion) => ({ jobs: [{ name: 'publish-marketplace', conclusion }] })
    assert.equal(previousPublishStatus([page('skipped')]), 'skipped')
    assert.equal(previousPublishStatus([{ jobs: [] }, page('success')]), 'success')
    for (const conclusion of ['failure', 'cancelled', null]) {
        assert.throws(() => previousPublishStatus([page(conclusion)]), /uncertain/)
    }
    assert.throws(() => previousPublishStatus([{ jobs: [] }]), /uncertain/)
    assert.throws(() => previousPublishStatus([{ message: 'Not Found' }]), /Invalid previous/)
})

test('checks the tag-free publishing job separately and fails closed on uncertain outcomes', () => {
    const job = (conclusion) => ({ name: 'publish-prerelease-without-tag', conclusion })
    const jobName = 'publish-prerelease-without-tag'
    assert.equal(previousPublishStatus([{ jobs: [job('skipped')] }], jobName), 'skipped')
    assert.equal(previousPublishStatus([{ jobs: [job('success')] }], jobName), 'success')
    for (const conclusion of ['failure', 'cancelled', null]) {
        assert.throws(() => previousPublishStatus([{ jobs: [job(conclusion)] }], jobName), /uncertain/)
    }
    assert.throws(
        () => previousPublishStatus([{ jobs: [{ name: 'publish-marketplace', conclusion: 'success' }] }], jobName),
        /uncertain/
    )
})
