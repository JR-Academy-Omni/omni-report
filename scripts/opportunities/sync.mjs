// 检查：node scripts/opportunities/sync.mjs --check hackathon-radar/2026-12-26.json
// 发布（只在 GitHub Actions 里跑）：同上去掉 --check，需要 PROD_API 和 TOKEN。
// 不合格的条目不发布，合格的照常发布；只要有一条不合格，最后就报错退出。
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { checkEntries, requestBody } from './entries.mjs';

const args = process.argv.slice(2);
const checkOnly = args.includes('--check');
const files = args.filter(arg => arg !== '--check');
const { PROD_API, TOKEN } = process.env;
if (files.length === 0) throw new Error('没有给文件名');
if (!checkOnly && (!PROD_API || !TOKEN)) throw new Error('缺 PROD_API 或 TOKEN');

const error = message => console.error(`::error::${message.replace(/\s*\n\s*/g, ' ')}`);
let ok = 0;
let failed = 0;

for (const file of files) {
  let results;
  try {
    results = checkEntries(JSON.parse(readFileSync(file, 'utf8')));
  } catch (e) {
    error(`${file} 读不了：${e.message}`);
    failed++;
    continue;
  }
  for (const { entry, problems } of results) {
    const name = `${file} | ${entry.title}`;
    if (problems.length > 0) {
      error(`不发布 ${name}：${problems.join('；')}`);
      failed++;
      continue;
    }
    if (checkOnly) {
      console.log(`合格 ${name}`);
      ok++;
      continue;
    }
    try {
      const res = await fetch(`${PROD_API}/admin-cms/opportunities/upsert`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${TOKEN}` },
        body: JSON.stringify(requestBody(entry, basename(file, '.json')))
      });
      if (!res.ok) throw new Error(`HTTP ${res.status} ${(await res.text()).slice(0, 200)}`);
      console.log(`已发布 ${name}`);
      ok++;
    } catch (e) {
      error(`发布失败 ${name}：${e.message}`);
      failed++;
    }
  }
}
console.log(`${checkOnly ? '合格' : '已发布'} ${ok} 条，不合格或失败 ${failed} 条`);
if (failed > 0) process.exitCode = 1;
