const { execFileSync } = require('node:child_process');

const packagePath = process.argv[2];
const expectedVersion = process.env.RELEASE_VERSION;
if (!packagePath || !expectedVersion) {
  throw new Error('A VSIX path and RELEASE_VERSION are required.');
}

execFileSync('unzip', ['-t', packagePath], { stdio: 'ignore' });
const packagedManifest = execFileSync(
  'unzip',
  ['-p', packagePath, 'extension/package.json'],
  { encoding: 'utf8' },
);
const manifest = JSON.parse(packagedManifest);

if (
  manifest.publisher !== 'openhab' ||
  manifest.name !== 'openhab' ||
  manifest.version !== expectedVersion
) {
  throw new Error(
    'Packaged VSIX metadata does not match openhab.openhab and the validated release version.',
  );
}

console.log(
  `Validated ${manifest.publisher}.${manifest.name} ${manifest.version}.`,
);
