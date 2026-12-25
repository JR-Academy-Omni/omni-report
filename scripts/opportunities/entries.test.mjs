import test from 'node:test';
import assert from 'node:assert/strict';
import { checkEntries, problemsOf, requestBody, summaryOf, wordCount } from './entries.mjs';

const now = new Date('2026-12-25T00:00:00Z');
const long = '主办方在活动页写明的具体内容'.repeat(8);
const good = () => ({
  type: 'hackathon',
  title: '线上做语音应用，争 3 万美元奖金：Example Hackathon',
  organizer: 'Example Global',
  prize: '一等奖 1 万美元',
  deadline: '2027-01-26T01:00:00.000Z',
  url: 'https://example.com/hack',
  region: 'global',
  detail: {
    about: long,
    benefits: ['一等奖 1 万美元', '二等奖 5000 美元'],
    eligibility: long,
    steps: ['注册账号', '提交作品'],
    dates: ['澳洲东部时间 1 月 26 日中午 12 点截止'],
    deliverables: long,
    limits: long,
    fit: long
  }
});
const has = (entry, pattern) => assert.match(problemsOf(entry, now).join('\n'), pattern);

test('合格条目：八段都进详情', () => {
  assert.deepEqual(problemsOf(good(), now), []);
  const body = requestBody(good(), '2026-12-26');
  assert.match(body.summary, /^这是什么\n/);
  assert.match(body.summary, /怎么参加\n1\. 注册账号\n2\. 提交作品/);
});
test('140 字以上就够；官网没写的几项可以省略，三项必填', () => {
  const entry = good();
  for (const key of ['about', 'dates', 'deliverables', 'limits', 'fit']) delete entry.detail[key];
  entry.detail.eligibility = '字'.repeat(140);
  assert.deepEqual(problemsOf(entry, now), []);
  assert.match(requestBody(entry, '2026-12-26').summary, /^能拿到什么\n/);
  for (const key of ['benefits', 'eligibility', 'steps']) {
    const without = good();
    delete without.detail[key];
    has(without, new RegExp(`缺 detail\\.${key}`));
  }
  has({ ...good(), detail: { ...good().detail, limits: '' } }, /官网没写就省略/);
});
test('太短、缺段、已截止都不合格', () => {
  const short = good();
  for (const key of ['about', 'eligibility', 'deliverables', 'limits', 'fit']) short.detail[key] = '很短';
  has(short, /详情只有 \d+ 字/);
  has({ ...good(), detail: undefined, summary: '一两句话' }, /缺 detail\.benefits/);
  has({ ...good(), deadline: '2026-12-24T00:00:00Z' }, /已经截止/);
  has({ ...good(), deadline: '2027-01-26' }, /带时区/);
});
test('内部备注和没翻译的词都拦住，不管在哪个字段', () => {
  for (const word of ['待确认', '待核实', '官网核实', '须核', 'TBA', '⚠️', 'Rolling', 'global']) {
    has({ ...good(), prize: `奖金 ${word}` }, /内部备注/);
    const entry = good();
    entry.detail.dates.push(`日期 ${word}`);
    has(entry, /内部备注/);
  }
});
test('奖金没公布、长期开放时，旧奖金和旧截止日期会被清空', () => {
  const entry = good();
  delete entry.prize;
  delete entry.deadline;
  assert.deepEqual(problemsOf(entry, now), []);
  const body = requestBody(entry, '2026-12-26');
  assert.equal(body.prize, '');
  assert.equal(body.deadline, null);
  has({ ...good(), prize: '' }, /不写 prize/);
});
test('同一网址写两次', () => {
  const [first, second] = checkEntries([good(), { ...good(), url: 'https://www.example.com/hack/' }], now);
  assert.deepEqual(first.problems, []);
  assert.match(second.problems.join(), /写了两次/);
});
test('字数按汉字和英文词算', () => {
  assert.equal(wordCount('最高 $5,000 美元，AWS Activate。'), 7);
  assert.ok(summaryOf(good().detail).length > 0);
});
