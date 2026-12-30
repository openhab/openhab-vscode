const assert = require('node:assert/strict')
const test = require('node:test')
const { verifyMarketplaceVersion } = require('./verify-marketplace-version')

function response(extensions) {
    return async () => ({ ok: true, json: async () => ({ results: [{ extensions }] }) })
}

function extension(versions = ['1.0.0', '1.1.1']) {
    return {
        publisher: { publisherName: 'openhab' },
        extensionName: 'openhab',
        versions: versions.map((version) => ({ version })),
    }
}

test('allows an unused version and rejects a publicly listed version', async () => {
    await verifyMarketplaceVersion('1.1.2', response([extension()]))
    await assert.rejects(verifyMarketplaceVersion('1.1.1', response([extension()])), /already lists/)
})

test('fails closed on errors and incomplete or unexpected Marketplace results', async () => {
    await assert.rejects(
        verifyMarketplaceVersion('1.1.2', async () => ({ ok: false, status: 503 })),
        /HTTP 503/
    )
    for (const extensions of [[], [extension([])], [{ ...extension(), extensionName: 'other' }], [extension([null])]]) {
        await assert.rejects(verifyMarketplaceVersion('1.1.2', response(extensions)), /Marketplace version query/)
    }
    await assert.rejects(verifyMarketplaceVersion('1.1.2-beta', response([extension()])), /numeric/)
})
