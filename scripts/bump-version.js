import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function parseVersion(ver) {
	const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(ver.trim());
	if (!m) throw new Error(`Invalid semantic version: ${ver}`);
	return [Number(m[1]), Number(m[2]), Number(m[3])];
}

export function bumpVersion(mode = 'patch') {
	const pkgPath = path.join(ROOT, 'package.json');
	const cargoPath = path.join(ROOT, 'src-tauri', 'Cargo.toml');
	const tauriPath = path.join(ROOT, 'src-tauri', 'tauri.conf.json');
	const constantsPath = path.join(ROOT, 'src', 'lib', 'constants.ts');

	const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
	const [major, feature, patch] = parseVersion(pkg.version);

	let nextVersion;
	if (/^\d+\.\d+\.\d+$/.test(mode)) {
		nextVersion = mode;
	} else if (mode === 'feature') {
		nextVersion = `${major}.${feature + 1}.0`;
	} else if (mode === 'patch') {
		nextVersion = `${major}.${feature}.${patch + 1}`;
	} else {
		throw new Error(`Unknown bump mode "${mode}". Use patch, feature, or 0.X.Y`);
	}

	// 1. package.json
	pkg.version = nextVersion;
	fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, '\t') + '\n', 'utf8');

	// 2. src-tauri/Cargo.toml
	const cargoRaw = fs.readFileSync(cargoPath, 'utf8');
	const cargoNext = cargoRaw.replace(/^version\s*=\s*"[^"]+"/m, `version = "${nextVersion}"`);
	fs.writeFileSync(cargoPath, cargoNext, 'utf8');

	// 3. src-tauri/tauri.conf.json
	const tauriConf = JSON.parse(fs.readFileSync(tauriPath, 'utf8'));
	tauriConf.version = nextVersion;
	fs.writeFileSync(tauriPath, JSON.stringify(tauriConf, null, 2) + '\n', 'utf8');

	// 4. src/lib/constants.ts
	const constantsRaw = fs.readFileSync(constantsPath, 'utf8');
	const constantsNext = constantsRaw.replace(
		/export const APP_VERSION = '[^']+';/,
		`export const APP_VERSION = '${nextVersion}';`
	);
	fs.writeFileSync(constantsPath, constantsNext, 'utf8');

	console.log(`[bump-version] ${pkg.version === nextVersion ? `${major}.${feature}.${patch} -> ${nextVersion}` : nextVersion}`);
	return nextVersion;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
	const mode = process.argv[2] || 'patch';
	bumpVersion(mode);
}
