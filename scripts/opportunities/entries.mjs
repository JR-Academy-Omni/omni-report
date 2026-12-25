// 比赛雷达条目的发布标准。规则说明见 ROUTINE_MARKETING_TOPICS.md Phase 2.5 第 5 步。
const TYPES = new Set(['hackathon', 'prize', 'accelerator', 'grant']);
const REGIONS = new Set(['AU', 'NZ', 'SG', 'MY', 'US', 'GB', 'CN', 'global']);
export const MIN_WORDS = 140;

// 用户看到的小标题，顺序就是展示顺序。
export const SECTIONS = [
  ['about', '这是什么'],
  ['benefits', '能拿到什么'],
  ['eligibility', '谁能报'],
  ['steps', '怎么参加'],
  ['dates', '关键日期'],
  ['deliverables', '要交什么'],
  ['limits', '费用和限制'],
  ['fit', '适合谁']
];
const LISTS = new Set(['benefits', 'steps', 'dates']);
// 其他几项官网没写就省略，不为此整条不收。
const REQUIRED = new Set(['benefits', 'eligibility', 'steps']);

// 查证备注和没翻译的词。只写在内部报告 md 里，不能发给用户。
// global 只拦小写，活动英文名里的 Global 不受影响。
const INTERNAL = [
  /待确认|待核实|待核对|待公告|未核实|须核|需核实|官网核实|官网未列|官网确认|第三方来源/,
  /\b(?:TBA|TBC|TBD)\b/i,
  /⚠/,
  /\brolling\b/i,
  /\bglobal\b/,
  /有条件再冲|最小动作|JR 讲师|本期不收/
];

// 和 Word 的「字数」一样：一个汉字算一个，一个英文词或数字算一个，标点不算。
export function wordCount(text) {
  return (text.match(/[\u4e00-\u9fff]|[A-Za-z0-9][A-Za-z0-9.,'’%/-]*/g) ?? []).length;
}

const filled = value => typeof value === 'string' && value.trim() !== '';

const shown = (key, value) =>
  LISTS.has(key) ? Array.isArray(value) && value.length > 0 && value.every(filled) : filled(value);

export function summaryOf(detail = {}) {
  return SECTIONS.filter(([key]) => shown(key, detail[key])).map(([key, heading]) => {
    const value = detail[key];
    if (!LISTS.has(key)) return `${heading}\n${value.trim()}`;
    const lines = value.map((line, i) => (key === 'steps' ? `${i + 1}. ` : '· ') + line.trim());
    return `${heading}\n${lines.join('\n')}`;
  }).join('\n\n');
}

export const urlKey = url => String(url).replace(/^https?:\/\/(www\.)?/i, '').replace(/[?#].*$/, '').replace(/\/$/, '');

// blocked：不能发给用户看。todo：照常发布，但要回官网补写。
// live 是线上已有条目的网址 → 介绍；本地自查时没有。
export function reviewEntry(entry, { now = new Date(), live } = {}) {
  const blocked = [];
  const todo = [];
  if (!filled(entry.title)) blocked.push('缺 title');
  if (!/^https:\/\/\S+$/.test(entry.url ?? '')) blocked.push('缺 url，或不是 https 链接');
  if (!TYPES.has(entry.type)) blocked.push(`type 不对：${entry.type}`);
  if (!REGIONS.has(entry.region)) blocked.push(`region 不对：${entry.region}`);
  if (entry.deadline !== undefined && !entry.ended) {
    const time = /T.*(?:Z|[+-]\d\d:\d\d)$/.test(entry.deadline) ? Date.parse(entry.deadline) : NaN;
    if (Number.isNaN(time)) blocked.push(`deadline 要写成带时区的 ISO 时间：${entry.deadline}`);
    else if (time <= now.getTime()) blocked.push('已经截止，不当新条目发；线上已有的改写成“已结束”，加 "ended": true');
  }
  if (entry.ended) {
    if (!/已结束/.test(entry.title ?? '')) blocked.push('已结束的条目，标题要写明“已结束”');
    if (live && !live.has(urlKey(entry.url))) blocked.push('已经结束，线上也没有这一条，不当新条目发');
  }

  const detail = entry.detail ?? {};
  const summary = summaryOf(detail);
  const text = [entry.title, entry.organizer, entry.prize, summary].filter(filled).join('\n');
  for (const pattern of INTERNAL) {
    const hit = text.match(pattern);
    if (hit) blocked.push(`出现内部备注或没翻译的词：${hit[0]}`);
  }
  if (/\*\*|^#|\]\(http/m.test(summary)) blocked.push('详情里有 Markdown 标记，用户会看到原始符号');

  for (const [key, heading] of SECTIONS) {
    const missing = detail[key] === undefined ? REQUIRED.has(key) : !shown(key, detail[key]);
    if (missing) todo.push(`补 detail.${key}（${heading}）`);
  }
  const words = wordCount(summary);
  if (words < MIN_WORDS) todo.push(`详情只有 ${words} 字，回官网补写到至少 ${MIN_WORDS} 字`);
  if (filled(entry.title) && !/[\u4e00-\u9fff]/.test(entry.title)) todo.push('标题补上中文，说清好处');
  if (!filled(entry.organizer)) todo.push('补 organizer');
  return { entry, blocked, todo };
}

export function reviewEntries(entries, options) {
  if (!Array.isArray(entries)) throw new Error('顶层必须是数组');
  return entries.map(entry => reviewEntry(entry, options));
}

export function requestBody(entry, date, live = new Map()) {
  const summary = summaryOf(entry.detail);
  const existing = live.get(urlKey(entry.url)) ?? '';
  // 这次写得太短，而线上已经有写好的介绍，就留着线上的。
  const keepLive = wordCount(summary) < MIN_WORDS && wordCount(existing) >= MIN_WORDS;
  return {
    type: entry.type,
    title: entry.title.trim(),
    ...(filled(entry.organizer) ? { organizer: entry.organizer.trim() } : {}),
    // 没有就清空，否则库里会留着上一次的旧奖金和旧截止日期。
    prize: filled(entry.prize) ? entry.prize.trim() : '',
    deadline: entry.deadline === undefined || entry.ended ? null : entry.deadline,
    url: entry.url,
    region: entry.region,
    status: 'open',
    source: `hackathon-radar ${date}`,
    ...(summary && !keepLive ? { summary } : {}),
    isPublished: true
  };
}
