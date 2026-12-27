import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

export function findInstallers(version) {
	const nsisDir = path.join(ROOT, 'src-tauri', 'target', 'release', 'bundle', 'nsis');
	const msiDir = path.join(ROOT, 'src-tauri', 'target', 'release', 'bundle', 'msi');

	const exePath = path.join(nsisDir, `AnYme_${version}_x64-setup.exe`);
	const msiPath = path.join(msiDir, `AnYme_${version}_x64_en-US.msi`);

	return { exePath, msiPath };
}

export function buildRelease() {
	const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
	console.log(`\n[build-release] Building AnYme v${pkg.version} installers via npx tauri build...`);
	execSync('npx tauri build', { cwd: ROOT, stdio: 'inherit' });

	const { exePath, msiPath } = findInstallers(pkg.version);
	for (const file of [exePath, msiPath]) {
		if (!fs.existsSync(file)) {
			throw new Error(`Missing expected installer bundle: ${file}`);
		}
		const sizeMb = (fs.statSync(file).size / (1024 * 1024)).toFixed(2);
		console.log(`[build-release] Built ${path.basename(file)} (${sizeMb} MB)`);
	}

	return { version: pkg.version, exePath, msiPath };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
	buildRelease();
}
