const audience = 'marketplace.visualstudio.com'
const publisher = process.env.MARKETPLACE_PUBLISHER
const requestUrl = process.env.ACTIONS_ID_TOKEN_REQUEST_URL
const requestToken = process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN

if (!publisher || !requestUrl || !requestToken) {
    throw new Error('GitHub Actions OIDC credentials and MARKETPLACE_PUBLISHER are required.')
}

Promise.resolve()
    .then(() => {
        const tokenUrl = new URL(requestUrl)
        tokenUrl.searchParams.set('audience', audience)
        return fetch(tokenUrl, {
            headers: {
                Accept: 'application/json',
                Authorization: `Bearer ${requestToken}`,
            },
        })
    })
    .then((tokenResponse) => {
        if (!tokenResponse.ok) {
            throw new Error(`GitHub Actions OIDC token request failed with HTTP ${tokenResponse.status}.`)
        }
        return tokenResponse.json()
    })
    .then((tokenResult) => {
        if (typeof tokenResult.value !== 'string' || !tokenResult.value) {
            throw new Error('GitHub Actions OIDC token response did not contain a token.')
        }
        return fetch('https://marketplace.visualstudio.com/_apis/gallery/token?api-version=7.2-preview.1', {
            method: 'POST',
            headers: {
                Accept: 'application/json',
                Authorization: `FederatedToken ${tokenResult.value}`,
                'Content-Type': 'application/json',
                'User-Agent': 'openhab-vscode-release-workflow',
            },
            body: JSON.stringify({ publisherName: publisher }),
        })
    })
    .then((exchangeResponse) => {
        if (!exchangeResponse.ok) {
            throw new Error(
                `Marketplace Trusted Publishing token exchange failed with HTTP ${exchangeResponse.status}.`
            )
        }
        return exchangeResponse.json()
    })
    .then((credentialResult) => {
        if (typeof credentialResult.credential !== 'string' || !credentialResult.credential) {
            throw new Error('Marketplace token exchange response did not contain a credential.')
        }
        console.log(
            'Marketplace Trusted Publishing token exchange succeeded; the credential was discarded without publishing.'
        )
    })
    .catch((error) => {
        console.error(error.message)
        process.exitCode = 1
    })
