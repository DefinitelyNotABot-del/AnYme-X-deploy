import { execSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function run(cmd) {
	console.log(`\n[verify] > ${cmd}`);
	execSync(cmd, { cwd: ROOT, stdio: 'inherit' });
}

export function verify(quick = false) {
	if (!quick) {
		run('npm test');
	}
	run('npm run build');
	run('cargo check --manifest-path src-tauri/Cargo.toml');
	console.log('\n[verify] All checks passed!');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
	verify(process.argv.includes('--quick'));
}
