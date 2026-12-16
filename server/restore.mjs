import { readFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

const root = fileURLToPath(new URL('../',import.meta.url));
const { project, files } = JSON.parse(await readFile(new URL('./assets.json', import.meta.url),'utf8'));
const verify = process.argv.includes('--prepare') || process.argv.includes('--verify-assets');
const issues = [];
for (const [name, hash, size] of files) {
  const path = join(root, name);
  try {
    const entry = await stat(path);
    if (!entry.isFile() || entry.size === 0) issues.push(name);
    else if (verify && (entry.size !== size || createHash('sha256').update(await readFile(path)).digest('hex') !== hash)) issues.push(name);
  } catch { issues.push(name); }
}
if (issues.length) {
  console.warn(project + ' · Check these assets against the complete release.\n' + issues.join('\n'));
  if (verify) process.exitCode = 1;
} else if (verify) console.log(project + ' · ' + files.length + ' packaged assets verified.');
