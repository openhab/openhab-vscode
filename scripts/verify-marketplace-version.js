const { isPreReleaseVersion } = require('./validate-release')

async function verifyMarketplaceVersion(version, request = fetch) {
    isPreReleaseVersion(version)
    const response = await request('https://marketplace.visualstudio.com/_apis/public/gallery/extensionquery', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json;api-version=7.2-preview.1',
        },
        body: JSON.stringify({
            filters: [{ criteria: [{ filterType: 7, value: 'openhab.openhab' }], pageNumber: 1, pageSize: 1 }],
            flags: 1,
        }),
        signal: AbortSignal.timeout(15000),
    })
    if (!response.ok) {
        throw new Error(`Marketplace version query failed with HTTP ${response.status}.`)
    }

    const result = await response.json()
    const extensions = result?.results?.[0]?.extensions
    if (!Array.isArray(extensions) || extensions.length !== 1) {
        throw new Error('Marketplace version query did not return exactly one extension.')
    }
    const extension = extensions[0]
    if (
        extension.extensionName !== 'openhab' ||
        extension.publisher?.publisherName !== 'openhab' ||
        !Array.isArray(extension.versions) ||
        !extension.versions.length ||
        extension.versions.some((entry) => typeof entry.version !== 'string' || !entry.version)
    ) {
        throw new Error('Marketplace version query returned an invalid extension or version list.')
    }
    if (extension.versions.some((entry) => entry.version === version)) {
        throw new Error(`Marketplace already lists version ${version}; refusing publication.`)
    }
}

if (require.main === module) {
    verifyMarketplaceVersion(process.argv[2])
        .then(() => console.log('The requested version is not in the public Marketplace version list.'))
        .catch((error) => {
            console.error(error.message)
            process.exitCode = 1
        })
}

module.exports = { verifyMarketplaceVersion }
