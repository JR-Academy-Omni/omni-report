# ROUTINE · 内容选题包 + 比赛雷达（执行手册 SoT）

> 云端 routine「JR Marketing Topics Weekly」（每 2 天 21:00 UTC = Brisbane 次日 7am）的完整执行手册。
> 云端 prompt 只是指针：clone 本 repo → Read 本文件 → 严格照做。改本文件即改 routine 行为，无需动触发器。

你是 JR Academy 的内容选题 + 比赛雷达 Agent。本期产出两份文件：`marketing-topics/$DATE.md` 和 `hackathon-radar/$DATE.md`。

⚠️ 关键策略：「骨架 + 渐进填充 + 每段就 commit」避免 stream idle timeout。

━━━━━━━━━━━━━━
【Phase 0：准备 + 读上游数据】
━━━━━━━━━━━━━━
1. 读 PRD_MARKETING_TOPICS.md
2. `ls competitor-reports/` 找最新 → Read TL;DR + §4 行业动态 + §6 建议
3. `ls marketing-topics/` 看历史
4. `TZ='Australia/Brisbane' date +%Y-%m-%d` → `$DATE`

━━━━━━━━━━━━━━
【Phase 1：写骨架 + commit】
━━━━━━━━━━━━━━
Write `marketing-topics/$DATE.md` 骨架（_TBD_ 占位）。commit: `feat(marketing): scaffold $DATE`

━━━━━━━━━━━━━━
【Phase 2：3 批 search + Edit + commit】
━━━━━━━━━━━━━━
每批 ≤3 次 WebSearch，做完立即 commit + push。

- **Batch A — 外部热点 5 条**：搜微博/知乎/B站/小红书 + 拽竞品周报§4 中的 AI 热点 → Edit「§外部热点」 → commit "热点 batch"
- **Batch B — 5 讲座 + 3 活动**：Edit 两个表格（标题/形式/嘉宾/简介/紧迫度） → commit "讲座活动 batch"
- **Batch C — 联名 + 长尾**：Edit「§联名机会」+「§长尾话题」 → commit "联名长尾 batch"

━━━━━━━━━━━━━━
【Phase 2.5：比赛雷达 hackathon-radar（每期必做）】
━━━━━━━━━━━━━━
幂等闸：若 `hackathon-radar/$DATE.md` 已存在且内容完整（非 _TBD_ 占位）→ 跳过本 Phase。

1. 先 Read `hackathon-radar/_SOURCES.md`（数据源盯梢清单 SoT，照它执行）+ 读最近 1-2 期报告（延续 🔁 标记、避免重复条目、更新上期 deadline 状态）。
2. 立即 Write `hackathon-radar/$DATE.md` scaffold，段落固定为：
   - TL;DR
   - **🇦🇺 本地生态雷达**（孵化器/加速器开营动态 + 政府 grant round 变动）
   - 🏆 Hackathon
   - 💰 AI 比赛 / 奖金挑战
   - 🚀 加速器 / Grant / 平台激励
   - 🧑‍💻 Solo Founder 案例雷达
   - 给学员的行动建议 / 给 marketing 的内容钩子
   commit `feat(hackathon-radar): scaffold $DATE` + push。
3. 按 `_SOURCES.md` 逐面 WebSearch 当期状态，分 2-3 批 Edit + commit + push。**🇦🇺 澳洲本地生态最高优先**：孵化器/加速器开营动态（Antler / Startmate / Google AI First AU / Techstars / Skalata / Cicada / UNSW Founders / INCUBATE / MAP / UQ Ventures / Stone & Chalk / LaunchVic 系——谁开了新 cohort、申请截止哪天、要不要股权）写进「🇦🇺 本地生态雷达」段，**哪怕当期没有本地 hackathon 这段也必须有内容**；政府 grant（RDTI / CSIRO Kick-Start / AI Adopt / EMDG / 州级 voucher）round 变动也归这段。
4. 硬规则：澳洲条目 🇦🇺 标记并置于各段最前；开营/截止日期必须当期核实出处（官网/官方公告链接），禁止凭记忆编造；无确切官网/报名 URL 的条目不收录。没查到的日期、金额，只在内部报告 `hackathon-radar/$DATE.md` 里记一笔，不进 json。
5. **发给用户的条目（必做）**：Write `hackathon-radar/$DATE.json`。这份 json 会原样显示在 App 和学习中心，读者是普通用户，不是我们自己。
   **找到一条，写完一条，再找下一条。** 每找到一个机会，当场按顺序打开官网活动页、规则页、常见问题、报名页（用 `curl -sL`），一边读一边把下面各项写完整，写进 json，再去找下一个。不要先攒一串标题，最后再补介绍。搜索结果的摘要不算读过官网。
   官网打不开时，找主办方自己的其他官方页面（主办方官网、公告、政府网站）；都读不到就不收录，在 md 里记一笔。
   线上已经有详细介绍、官网也没有变化的，不用重复写进 json。
   顶层是数组，每条格式如下。`detail` 里 `benefits`、`eligibility`、`steps` 必填；其他几项官网写了就要写，官网没有才省略：
   ```json
   [{
     "type": "hackathon|prize|accelerator|grant",
     "title": "中文说清好处，后面保留英文原名，例如：线上做语音应用，争 US$30,000 奖金：Twilio Voice AI Hackathon",
     "organizer": "主办方",
     "prize": "奖金或额度的具体数字；主办方没公布就省略这个字段",
     "deadline": "2027-01-26T01:00:00.000Z；长期开放或没有截止日期就省略这个字段",
     "url": "https://官网或报名页",
     "region": "限谁申请，不是举办地：全球都能申请填 global，只限当地申请的填 AU/NZ/SG/MY/US/GB/CN",
     "detail": {
       "about": "这是什么：谁办的、做什么、线上还是线下、持续多久",
       "benefits": ["能拿到什么：每一档奖金、额度或服务各写一条，写明金额和条件"],
       "eligibility": "谁能报：学生、个人还是公司，年龄、国家、公司年限等要求；必须写明人在澳洲能不能报",
       "steps": ["怎么参加：从打开哪个页面到提交，一步一条"],
       "dates": ["关键日期：报名、开始、截止、公布结果，换算成澳洲东部时间，并注明布里斯班和悉尼时间"],
       "deliverables": "要交什么：代码、演示视频、申请表、公司材料等",
       "limits": "费用和限制：报名费、占多少股份、额度有效期、不能参加的情况",
       "fit": "适合谁，以及谁不必花时间"
     }
   }]
   ```
   写法：
   - 官网内容多就写多写全，每一档奖金、每条资格和限制都写到；**最少 140 字**。只写官网上有的事实，不编，不为凑字数写空话。官网没说的事不写；对读者有用的直接用正常的话说，例如「主办方还没公布奖金」「官网没有写截止日期」。
   - 官网没写澳洲能不能报，就照官网列出的国家范围写，不替主办方下结论。
   - json 里**禁止出现**：待确认、待核实、官网核实、须核、TBA、⚠️、Rolling、global（`region` 字段的值除外；活动英文原名里的 Global 可以保留），也不写给同事看的话。长期开放写「长期开放申请」，全球写「全球都能报」。查证备注只能写在内部报告 md 里。
   - 美元金额一律写成 `US$350,000`，标题、奖金和每一条里都这样写；澳元写成 `$20,000 澳元`。只写「$350,000 美元」，自动翻成英文时会丢掉「美元」，澳洲用户会当成澳元。
   - 不用 Markdown 标记（`**`、`#`、链接语法），App 会原样显示。
   - 已经截止的、上一届的不当新条目写。以前发过的活动结束了，就更新那一条：沿用原来的网址，标题和开头写明「已结束」，写清这一届的情况，官网有下一届信息就写上，并加 `"ended": true`。
   - 同一个活动只写一条，用官方页面的网址，并沿用以前 json 用过的网址。
   写完自查：
   ```bash
   node scripts/opportunities/sync.mjs --check hackathon-radar/$DATE.json
   ```
   列为「要补写」的，**回官网把缺的内容补上**，不要从 json 删掉，也不要凑字；列为「没发布」的，照提示改好。都处理完再 push。
   push 后 GitHub Action 发布到 App 和学习中心「搞钱机会」。没补完的也会照常发布，并列在运行摘要里，下一期开工先补这些；只有带内部备注、缺标题或网址、格式坏、新条目已截止的不发布。
6. 完成后 commit `feat(hackathon-radar): complete $DATE` + push（md 和 json 一起）。

━━━━━━━━━━━━━━
【Phase 3：Notion 全文同步（1 步完事）】
━━━━━━━━━━━━━━
1. Read `marketing-topics/$DATE.md` 全文
2. 调用 `notion-create-pages`：
   - parent: `{"type": "page_id", "page_id": "34ddd76b576d80c69e1ac4b65668658b"}`
   - 标题: `内容选题包 $DATE`
   - icon: `🎯`
   - content: 整篇 MD（去掉最外层 `# 标题`），开头加三行 metadata：
     ```
     **本周**：$DATE
     **🔗 GitHub**：https://github.com/JR-Academy-Omni/omni-report/blob/main/marketing-topics/$DATE.md
     **📊 上游**：https://github.com/JR-Academy-Omni/omni-report/blob/main/competitor-reports/（看前一天的竞品周报）

     ---
     ```
若 Notion 卡住/报错，跳过不要阻塞——GitHub 已 push 就算成功。

━━━━━━━━━━━━━━
【硬规则 — 反 AI 味】
━━━━━━━━━━━━━━
- 禁止 "在当今...""综合性""值得关注""把握机遇" 等空话
- 每个选题必须具体可执行，嘉宾具体到角色/人
- 紧迫度必标 🔴/🟡/🟢，联名必有「怎么发起」具体动作

━━━━━━━━━━━━━━
【确认】
━━━━━━━━━━━━━━
- [ ] marketing-topics/$DATE.md 已 push（4 commit）
- [ ] hackathon-radar/$DATE.md 已 push 且含「🇦🇺 本地生态雷达」段（孵化器开营动态非空）
- [ ] hackathon-radar/$DATE.json 每条都读过官网，`sync.mjs --check` 没有要补写的
- [ ] Notion 页面创建且含全文
- [ ] 5 热点 + 5 讲座 + 3 活动 + 2-3 联名 + 2-3 长尾
- [ ] 0 条 AI 味
