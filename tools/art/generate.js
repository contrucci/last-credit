// Generates the missing images one at a time with Codex ($imagegen, ChatGPT login, no API key).
// Stops at the first failure, such as a usage limit. Run again to continue.
import { spawnSync } from 'node:child_process';
import { existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { SHEETS } from './manifest.js';
import { UI_SHEETS } from './ui-manifest.js';

const raw = fileURLToPath(new URL('../../assets/raw/', import.meta.url));
const logs = fileURLToPath(new URL('../../test-output/', import.meta.url));
mkdirSync(logs, { recursive: true });
const env = { ...process.env };
delete env.OPENAI_API_KEY;
delete env.CODEX_API_KEY;

for (const sheet of [...SHEETS, ...UI_SHEETS]) {
  const file = `${raw}${sheet.name}.png`;
  if (existsSync(file)) continue;
  const prompt = `$imagegen Generate ONE image, ${sheet.pixels}, with the built-in image_gen tool. Then copy the generated PNG into the current working directory as ${sheet.name}.png. Do not use the CLI fallback or any API key. Do not generate more than one image. Use this prompt:\n\n${sheet.prompt}\n`;
  const started = Date.now();
  const run = spawnSync('codex', ['exec', '-i', 'sheet-01-shooters.png', '-s', 'workspace-write', '-'],
    { cwd: raw, input: prompt, env, shell: true, encoding: 'utf8', timeout: 900000, maxBuffer: 1 << 26 });
  writeFileSync(`${logs}${sheet.name}.log`, `${run.stdout}\n${run.stderr}`);
  if (!existsSync(file)) {
    console.log(`STOPPED at ${sheet.name} (exit ${run.status}). See test-output/${sheet.name}.log`);
    console.log(`${run.stdout}\n${run.stderr}`.split('\n').slice(-12).join('\n'));
    process.exit(1);
  }
  console.log(`${sheet.name} done in ${Math.round((Date.now() - started) / 1000)}s`);
}
console.log('all images are present');
