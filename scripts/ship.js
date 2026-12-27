import { bumpVersion } from './bump-version.js';
import { verify } from './verify.js';
import { buildRelease } from './build-release.js';
import { deploy } from './deploy.js';

const args = process.argv.slice(2);
let bumpMode = 'patch';
let descriptionArgs = args;

if (args[0] === 'feature' || args[0] === 'patch' || /^\d+\.\d+\.\d+$/.test(args[0] || '')) {
	bumpMode = args[0];
	descriptionArgs = args.slice(1);
}

const description = descriptionArgs.join(' ').trim();
if (!description) {
	console.error('Usage: node scripts/ship.js [patch|feature|0.X.Y] "<description>"');
	process.exit(1);
}

const nextVersion = bumpVersion(bumpMode);
verify(false);
buildRelease();
deploy(description);
console.log(`\n[ship] Completed full release v${nextVersion}!`);
