import test from 'node:test';
import assert from 'node:assert/strict';
import { requestBody, reviewEntry, summaryOf, urlKey, wordCount } from './entries.mjs';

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
const review = (entry, live) => reviewEntry(entry, { now, live });
const blocked = (entry, pattern, live) => assert.match(review(entry, live).blocked.join('\n'), pattern);

test('写全的条目：直接发布，没有要补的', () => {
  const { blocked, todo } = review(good());
  assert.deepEqual([blocked, todo], [[], []]);
  assert.match(summaryOf(good().detail), /怎么参加\n1\. 注册账号\n2\. 提交作品/);
});
test('字数不足、缺项只提醒，照常发布', () => {
  const entry = { ...good(), title: 'Example Hackathon', detail: { benefits: ['奖金 1 万美元'] } };
  const { blocked, todo } = review(entry);
  assert.deepEqual(blocked, []);
  for (const pattern of [/补 detail\.eligibility/, /补 detail\.steps/, /回官网补写/, /标题补上中文/]) assert.match(todo.join('\n'), pattern);
  assert.deepEqual(review({ ...good(), detail: undefined }).blocked, []);
});
test('官网没写的几项可以省略', () => {
  const entry = good();
  for (const key of ['about', 'dates', 'deliverables', 'limits', 'fit']) delete entry.detail[key];
  entry.detail.eligibility = '字'.repeat(140);
  assert.deepEqual(review(entry).todo, []);
});
test('内部备注、缺标题或网址、格式坏的不发布', () => {
  for (const word of ['待确认', '待核实', '官网核实', '须核', 'TBA', '⚠️', 'Rolling', 'global']) {
    blocked({ ...good(), prize: `奖金 ${word}` }, /内部备注/);
    const entry = good();
    entry.detail.dates.push(`日期 ${word}`);
    blocked(entry, /内部备注/);
  }
  blocked({ ...good(), title: '' }, /缺 title/);
  blocked({ ...good(), url: undefined }, /缺 url/);
  blocked({ ...good(), deadline: '2027-01-26' }, /带时区/);
});
test('已结束的不当新条目发，线上已有的可以改成已结束', () => {
  blocked({ ...good(), deadline: '2026-12-24T00:00:00Z' }, /已经截止/);
  const ended = { ...good(), title: '已结束：Example Hackathon', ended: true, deadline: '2026-12-24T00:00:00Z' };
  blocked(ended, /不当新条目发/, new Map());
  const live = new Map([[urlKey('https://www.example.com/hack/'), '旧介绍']]);
  assert.deepEqual(review(ended, live).blocked, []);
  assert.equal(requestBody(ended, '2026-12-26', live).deadline, null);
  blocked({ ...ended, title: 'Example Hackathon' }, /标题要写明/, live);
});
test('没有奖金和截止日期时清空旧值；太短时不覆盖线上写好的介绍', () => {
  const entry = good();
  delete entry.prize;
  delete entry.deadline;
  const body = requestBody(entry, '2026-12-26');
  assert.deepEqual([body.prize, body.deadline], ['', null]);
  const short = { ...good(), detail: { benefits: ['奖金 1 万美元'] } };
  const live = new Map([[urlKey(short.url), '字'.repeat(200)]]);
  assert.equal('summary' in requestBody(short, '2026-12-26', live), false);
  assert.equal('summary' in requestBody(short, '2026-12-26'), true);
});
test('字数按汉字和英文词算', () => {
  assert.equal(wordCount('最高 $5,000 美元，AWS Activate。'), 7);
});
