import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { findInstallers } from './build-release.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DEPLOY_DIR = path.resolve(ROOT, '..', 'AnYme-X-deploy');
const DEPLOY_REPO_URL = 'https://github.com/DefinitelyNotABot-del/AnYme-X-deploy.git';

function run(cmd, cwd) {
	console.log(`[deploy] (${path.basename(cwd)}) > ${cmd}`);
	execSync(cmd, { cwd, stdio: 'inherit' });
}

function hasPendingGitChanges(cwd) {
	const out = execSync('git status --porcelain', { cwd, encoding: 'utf8' });
	return out.trim().length > 0;
}

function ensureDeployRepo() {
	if (!fs.existsSync(path.join(DEPLOY_DIR, '.git'))) {
		console.log(`[deploy] Cloning ${DEPLOY_REPO_URL} (shallow) into ${DEPLOY_DIR}...`);
		execSync(`git clone --depth 1 "${DEPLOY_REPO_URL}" "${DEPLOY_DIR}"`, {
			cwd: path.dirname(DEPLOY_DIR),
			stdio: 'inherit'
		});
	} else {
		run('git pull --ff-only origin main', DEPLOY_DIR);
	}
}

export function deploy(description = 'Release update') {
	const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
	const version = pkg.version;
	const { exePath, msiPath } = findInstallers(version);

	if (!fs.existsSync(exePath) || !fs.existsSync(msiPath)) {
		throw new Error(
			`Installers for v${version} not found. Run "node scripts/build-release.js" first.`
		);
	}

	// 1. Update AnYme-X-deploy with installers & version.json
	ensureDeployRepo();

	fs.copyFileSync(exePath, path.join(DEPLOY_DIR, 'AnYme-X-Setup.exe'));
	fs.copyFileSync(msiPath, path.join(DEPLOY_DIR, 'AnYme-X-Setup.msi'));

	const deployScriptsDir = path.join(DEPLOY_DIR, 'scripts');
	fs.mkdirSync(deployScriptsDir, { recursive: true });
	for (const file of fs.readdirSync(path.join(ROOT, 'scripts'))) {
		if (file.endsWith('.js')) {
			fs.copyFileSync(path.join(ROOT, 'scripts', file), path.join(deployScriptsDir, file));
		}
	}

	const versionJsonPath = path.join(DEPLOY_DIR, 'version.json');
	const existing = fs.existsSync(versionJsonPath)
		? JSON.parse(fs.readFileSync(versionJsonPath, 'utf8'))
		: {};

	const today = new Date().toISOString().slice(0, 10);
	const cleanDesc = description.replace(/^v\d+\.\d+\.\d+\s*:\s*/i, '').trim();
	const updatedVersionJson = {
		...existing,
		version,
		releaseDate: today,
		downloadUrl: 'https://github.com/DefinitelyNotABot-del/AnYme-X-deploy/raw/main/AnYme-X-Setup.exe',
		msiUrl: 'https://github.com/DefinitelyNotABot-del/AnYme-X-deploy/raw/main/AnYme-X-Setup.msi',
		changelog: `v${version}: ${cleanDesc}`
	};
	fs.writeFileSync(versionJsonPath, JSON.stringify(updatedVersionJson, null, 2) + '\n', 'utf8');

	run('git add AnYme-X-Setup.exe AnYme-X-Setup.msi version.json scripts', DEPLOY_DIR);
	if (hasPendingGitChanges(DEPLOY_DIR)) {
		run(`git commit -m "Release v${version}: ${cleanDesc.replace(/"/g, '\\"')}"`, DEPLOY_DIR);
		run('git push origin main', DEPLOY_DIR);
	} else {
		console.log('[deploy] No changes to push to AnYme-X-deploy.');
	}

	// 2. Commit & push source code to private AnYme repo
	run('git add -A', ROOT);
	if (hasPendingGitChanges(ROOT)) {
		run(`git commit -m "v${version}: ${cleanDesc.replace(/"/g, '\\"')}"`, ROOT);
		run('git push origin main', ROOT);
	} else {
		console.log('[deploy] Source repo already up to date.');
	}

	console.log(`\n[deploy] Successfully deployed v${version} to AnYme-X-deploy and pushed source to AnYme!`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
	const desc = process.argv.slice(2).join(' ').trim() || 'Release update';
	deploy(desc);
}
