const { execFileSync } = require('node:child_process')

const packagePath = process.argv[2]
const expectedVersion = process.env.RELEASE_VERSION
const expectedPreRelease = process.env.RELEASE_PRE_RELEASE === 'true'
if (!packagePath || !expectedVersion) {
    throw new Error('A VSIX path and RELEASE_VERSION are required.')
}

execFileSync('unzip', ['-t', packagePath], { stdio: 'ignore' })
const packagedManifest = execFileSync('unzip', ['-p', packagePath, 'extension/package.json'], { encoding: 'utf8' })
const packagedVsixManifest = execFileSync('unzip', ['-p', packagePath, 'extension.vsixmanifest'], { encoding: 'utf8' })
const manifest = JSON.parse(packagedManifest)
const isPreRelease = packagedVsixManifest.includes('Microsoft.VisualStudio.Code.PreRelease')

if (manifest.publisher !== 'openhab' || manifest.name !== 'openhab' || manifest.version !== expectedVersion) {
    throw new Error('Packaged VSIX metadata does not match openhab.openhab and the validated release version.')
}
if (isPreRelease !== expectedPreRelease) {
    throw new Error('Packaged VSIX prerelease metadata does not match the validated version channel.')
}

console.log(`Validated ${manifest.publisher}.${manifest.name} ${manifest.version}.`)
