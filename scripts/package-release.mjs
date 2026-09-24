import { mkdir, mkdtemp, rename, rm } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = fileURLToPath(new URL('../', import.meta.url));
const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai' }).format(new Date());
const name = process.argv[2] ?? `toy-${today}-1`;
if (!/^toy-\d{4}-\d{2}-\d{2}-\d+$/.test(name)) throw new Error('发布名称格式：toy-YYYY-MM-DD-N');
const output = resolve(root, 'output');
await mkdir(output, { recursive: true });
const staging = await mkdtemp(join(output, '.package-'));
const site = join(staging, 'site');
const archive = join(staging, `${name}.zip`);
function run(command, args, cwd = root) {
  const result = spawnSync(command, args, { cwd, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${command} 退出码：${result.status}`);
}
try {
  // Production output only; testing and gameplay verification remain user-owned.
  run(process.execPath, [resolve(root, 'node_modules/vite/bin/vite.js'), 'build', '--outDir', site]);
  run('/usr/bin/zip', ['-q', '-r', archive, '.'], site);
  await rm(join(output, name), { recursive: true, force: true });
  await rename(site, join(output, name));
  // Keep the previous archive until its replacement is fully written.
  await rename(archive, resolve(root, `${name}.zip`));
  console.log(`发布包：${resolve(root, `${name}.zip`)}`);
} finally {
  await rm(staging, { recursive: true, force: true });
}
