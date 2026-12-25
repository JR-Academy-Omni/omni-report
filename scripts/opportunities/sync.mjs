// 自查：node scripts/opportunities/sync.mjs --check hackathon-radar/2026-12-26.json
// 发布（只在 GitHub Actions 里跑）：同上去掉 --check，需要 PROD_API 和 TOKEN。
// 写得不够的照常发布，并列进运行摘要，等着回官网补写；只有不能给用户看的才不发布并报错。
import { appendFileSync, readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { requestBody, reviewEntries, urlKey } from './entries.mjs';

const args = process.argv.slice(2);
const checkOnly = args.includes('--check');
const files = args.filter(arg => arg !== '--check');
const { PROD_API, TOKEN, GITHUB_STEP_SUMMARY } = process.env;
if (files.length === 0) throw new Error('没有给文件名');
if (!checkOnly && (!PROD_API || !TOKEN)) throw new Error('缺 PROD_API 或 TOKEN');

// 线上已有的机会：网址 → 介绍，读 App 用的公开接口。机会只会出现在这三个分类里。
async function readLive() {
  const live = new Map();
  for (const category of ['earn', 'government', 'software']) {
    for (let page = 1, more = true; more; page++) {
      const res = await fetch(`${PROD_API}/app-deals/browse/items?limit=60&category=${category}&page=${page}`);
      if (!res.ok) throw new Error(`读不到线上条目：HTTP ${res.status}`);
      const { docs, hasNextPage } = await res.json();
      for (const doc of docs.filter(d => String(d.id).startsWith('opportunity-'))) {
        for (const url of [doc.externalUrl, ...(doc.sourceRefs ?? []).map(ref => ref.externalUrl)]) live.set(urlKey(url), doc.description);
      }
      more = hasNextPage;
    }
  }
  if (live.size === 0) throw new Error('公开接口里一条机会都没读到');
  return live;
}

const oneLine = text => text.replace(/\s*\n\s*/g, ' ');
const report = [];
let ok = 0;
let failed = 0;
const live = checkOnly ? undefined : await readLive();

for (const file of files) {
  let results;
  try {
    results = reviewEntries(JSON.parse(readFileSync(file, 'utf8')), { live });
  } catch (e) {
    console.error(oneLine(`::error::${file} 读不了：${e.message}`));
    failed++;
    continue;
  }
  for (const { entry, blocked, todo } of results) {
    const name = `${entry.title} ${entry.url}`;
    try {
      if (blocked.length > 0) throw new Error(blocked.join('；'));
      if (!checkOnly) {
        const res = await fetch(`${PROD_API}/admin-cms/opportunities/upsert`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${TOKEN}` },
          body: JSON.stringify(requestBody(entry, basename(file, '.json'), live))
        });
        if (!res.ok) throw new Error(`HTTP ${res.status} ${(await res.text()).slice(0, 200)}`);
      }
      ok++;
      console.log(`${checkOnly ? '可以发布' : '已发布'} ${name}`);
      if (todo.length > 0) {
        console.log(oneLine(`::warning::要补写 ${name}：${todo.join('；')}`));
        report.push(`- 要补写：${name}：${todo.join('；')}`);
      }
    } catch (e) {
      failed++;
      console.error(oneLine(`::error::没发布 ${name}：${e.message}`));
      report.push(`- 没发布：${name}：${e.message}`);
    }
  }
}
const total = `${checkOnly ? '可以发布' : '已发布'} ${ok} 条，没发布 ${failed} 条，要补写 ${report.filter(line => line.startsWith('- 要补写')).length} 条`;
console.log(total);
if (GITHUB_STEP_SUMMARY) appendFileSync(GITHUB_STEP_SUMMARY, `${total}\n\n${report.join('\n')}\n`);
if (failed > 0) process.exitCode = 1;
