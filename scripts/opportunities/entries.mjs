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

export function summaryOf(detail) {
  return SECTIONS.filter(([key]) => detail[key] !== undefined).map(([key, heading]) => {
    const value = detail[key];
    if (!LISTS.has(key)) return `${heading}\n${value.trim()}`;
    const lines = value.map((line, i) => (key === 'steps' ? `${i + 1}. ` : '· ') + line.trim());
    return `${heading}\n${lines.join('\n')}`;
  }).join('\n\n');
}

export function problemsOf(entry, now = new Date()) {
  const problems = [];
  if (!TYPES.has(entry.type)) problems.push(`type 不对：${entry.type}`);
  if (!REGIONS.has(entry.region)) problems.push(`region 不对：${entry.region}`);
  if (!/^https:\/\/\S+$/.test(entry.url ?? '')) problems.push('url 不是 https 链接');
  if (!filled(entry.organizer)) problems.push('缺 organizer');
  if (!filled(entry.title) || !/[\u4e00-\u9fff]/.test(entry.title)) problems.push('title 要用中文说清好处，再保留英文原名');
  if (entry.prize !== undefined && !filled(entry.prize)) problems.push('奖金没公布时不写 prize 字段');
  if (entry.deadline !== undefined) {
    const time = /T.*(?:Z|[+-]\d\d:\d\d)$/.test(entry.deadline) ? Date.parse(entry.deadline) : NaN;
    if (Number.isNaN(time)) problems.push(`deadline 要写成带时区的 ISO 时间：${entry.deadline}`);
    else if (time <= now.getTime()) problems.push(`已经截止：${entry.deadline}`);
  }

  const detail = entry.detail ?? {};
  const invalid = SECTIONS.filter(([key]) => {
    if (detail[key] === undefined) return REQUIRED.has(key);
    return LISTS.has(key)
      ? !(Array.isArray(detail[key]) && detail[key].length > 0 && detail[key].every(filled))
      : !filled(detail[key]);
  });
  for (const [key, heading] of invalid) {
    problems.push(REQUIRED.has(key) ? `缺 detail.${key}（${heading}）` : `detail.${key}（${heading}）是空的，官网没写就省略`);
  }

  let text = [entry.title, entry.organizer, entry.prize, JSON.stringify(detail)].filter(filled).join('\n');
  if (invalid.length === 0) {
    const summary = summaryOf(detail);
    const words = wordCount(summary);
    if (words < MIN_WORDS) problems.push(`详情只有 ${words} 字，至少 ${MIN_WORDS} 字；官网内容不够就不要收录，不要凑字`);
    if (/\*\*|^#|\]\(http/m.test(summary)) problems.push('详情里有 Markdown 标记，用户会看到原始符号');
  }
  for (const pattern of INTERNAL) {
    const hit = text.match(pattern);
    if (hit) problems.push(`出现内部备注或没翻译的词：${hit[0]}`);
  }
  return problems;
}

// 同一个文件里重复的网址只会互相覆盖，后面的算错。
export function checkEntries(entries, now = new Date()) {
  if (!Array.isArray(entries)) throw new Error('顶层必须是数组');
  const seen = new Set();
  return entries.map(entry => {
    const problems = problemsOf(entry, now);
    const url = String(entry.url).replace(/^https?:\/\/(www\.)?/, '').replace(/[?#].*$/, '').replace(/\/$/, '');
    if (seen.has(url)) problems.push('同一个网址写了两次');
    seen.add(url);
    return { entry, problems };
  });
}

export function requestBody(entry, date) {
  return {
    type: entry.type,
    title: entry.title.trim(),
    organizer: entry.organizer.trim(),
    // 没有就清空，否则库里会留着上一次的旧奖金和旧截止日期。
    prize: entry.prize === undefined ? '' : entry.prize.trim(),
    deadline: entry.deadline === undefined ? null : entry.deadline,
    url: entry.url,
    region: entry.region,
    status: 'open',
    source: `hackathon-radar ${date}`,
    summary: summaryOf(entry.detail),
    isPublished: true
  };
}
