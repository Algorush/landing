import { cp, mkdir, rm } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const output = path.join(root, 'dist');
const demos = [
  ['kitchen-configurator-source', 'kitchen'],
  ['pergola-configurator-source', 'pergola'],
  ['wardrobe-collections-source', 'wardrobe'],
];

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const file of ['index.html', 'styles.css', 'script.js', 'fx.js']) {
  await cp(path.join(root, file), path.join(output, file));
}

await cp(path.join(root, 'img'), path.join(output, 'img'), { recursive: true });

for (const [sourceName, demoName] of demos) {
  const source = path.join(root, sourceName);
  const install = spawnSync('npm', ['install', '--no-audit', '--no-fund'], { cwd: source, stdio: 'inherit', shell: process.platform === 'win32' });
  if (install.status !== 0) throw new Error(`Dependency installation failed in ${sourceName}`);
  const build = spawnSync('npm', ['run', 'build'], { cwd: source, stdio: 'inherit', shell: process.platform === 'win32' });
  if (build.status !== 0) throw new Error(`Build failed in ${sourceName}`);
  const destination = path.join(output, 'demos', demoName);
  await mkdir(destination, { recursive: true });
  await cp(path.join(source, 'dist'), destination, { recursive: true });
  console.log(`Built ${demoName} configurator → dist/demos/${demoName}`);
}
