# Write it down launch film, line 1 - v7 delivery report

任务 zd-wid-line1-v7（SCOUT）。船长官话：把首映影片第 1 镜从 v6 重拍为 v7 —— 节奏放慢、擦除换成甲/乙版的 A&prime; 与 D、纸面不重打、倒计时与擦除落在同一段文字上、补 DRAFT GONE 终态、加 Ginsberg 式速打流与"复制丢给 AI"收尾、全片文案重写为真实写作、配音效。本报告自含全部证据。

## 交付物

| 文件 | 规格 |
|---|---|
| `full-P.mp4` / `full-K.mp4`（data 与 `~/Desktop/writeitdown-line1-v7/` 双份） | 1920×1080 · 61.233 s · 3674 帧 · H.264/AAC |
| `feed-P.mp4` / `feed-K.mp4` | 1080×1080 · 55.450 s · 3327 帧 · H.264/AAC |
| `~/Desktop/writeitdown-line1-v7.html` + `~/Desktop/writeitdown-line1-v7/` | 浅色单页中文交付页：分镜表（时码/银幕文字/声音/性质标注）、四条影片内嵌可播、文案问题回答、诚实边界、验收摘要 |
| `data/zd-wid-line1-v7/contact-{full-P,full-K,feed-P,feed-K}.jpg` | 全片接触印相（每拍一格，154/154/139/139 格） |
| `data/zd-wid-line1-v7/*-shotNN-*.png` | 逐拍截帧（full 58 张/片，feed 49 张/片，全部从交付 MP4 抽取，全部人工过目） |
| 工作副本 `/var/tmp/2026-10-06-wid-line1-v7/` | Remotion 工程（tpl，新组件 `tpl/src/Open7.tsx`）、两次新录制（rec/v7、rec/v7flow）、声音合成 `synth_sfx.py`、混音 `mux_v7.py`、全部验收脚本；原始 v6/甲乙工程未动 |

## 一、新拍摄（全部真实、确定性录制）

用既有的 `rec/rec.mjs`（Playwright fake clock，live https://writeitdown.app，1280×720 @2x，60 fps，seed 7）今天新录两条 take：

**v7 take（1033 帧）**：进房 → 打字 "I keep trying to"（f219 完成）→ 三个句点（f274/313/361，"I keep trying to..." 尾缀悬停）→ 静持 → **Backspace（f517，产品原生拒绝：±2px 抖动 + 警示描边，草稿不变）** → 静默 → warn f661 → 数字 3/2/1 于 f668/728/788 → wipe f841 → 报告 `DRAFT WIPED - 0:48 UNUSED. TYPE TO RESTART.`。这一条 take 一次覆盖船皮 b（不重打的持有）、c（拒绝）、d（同一段文字上的倒计时）。
**v7flow take（1650 帧）**：17 个短句碎片快速连打，行间 **Enter 硬换行**（`insertParagraph` 是产品真实输入路径，writeitdown/room.js:8 的 insertion 集合包含 insertParagraph/insertLineBreak），最后一行 "still typing" 于 f1351 完成，hold 到 f1650，结束态 66 WORDS、clock 0:35、未触发倒计时。逐行帧号在 rec/v7flow/v7flow.log。

帧号锚点写死在 Open7.tsx 的 `V7`/`FLOW` 常量（tpl/src/Open7.tsx:47-49）。

## 二、结构与文案（船皮 g）

保留 145 BPM 格网（`b(n)=round(n*3600/145)`，Full.tsx 的 beatGrid），**每个镜头整拍**，无需重排格网。宽版 14 镜（feed 同构、持有略短）：

| # | 镜 | 拍数(宽) | 内容 |
|---|---|---|---|
| 0 | 品牌卡 | 8 | Always want to write something, |
| 1 | 品牌卡 | 8 | but you just can't? |
| 2 | 产品（真实） | 12 | 整页纸面静持 "I keep trying to..."，光标闪烁，**不重打** |
| 3 | 品牌卡 | 8 | So we force you to write it down. |
| 4 | 产品（真实+授权叠加） | 8 | 键帽淡入 → Backspace → 原生拒绝抖动 → BLOCKED.（press 落在整数拍：宽 beat 40 / 方 beat 38） |
| 5 | A&prime; 演示 | 10 | 字从尾词倒退回独光标（to... → trying → keep → I），画面内标注 WHAT ERASING WOULD LOOK LIKE. |
| 6 | 品牌卡 | 12 | No backspace. You can't fix a sentence you haven't finished. |
| 7 | 产品（真实） | 10 | 同一张纸同一段文字：静默 → 色洗 → 3/2/1（数字落整数拍 beat 70/72/74）→ 产品原句 KEEP TYPING OR THE DRAFT IS DELETED. |
| 8 | D 演示 | 14 | 纸折成多面纸团掷出 → 落回空纸 + 红色大字 **DRAFT GONE.** + 产品真实报告行 |
| 9 | 品牌卡 | 6 | The only way to keep it is to finish it. |
| 10 | 产品（真实） | 18 | 速打流 17 行（快是刻意的对比拍；末四行放慢到可读速），镜头缓拉 |
| 11 | 产品+叠加 | 8 | 选取扫过编辑窗 → ⌘ C → COPIED. |
| 12 | AI 面板（演示） | 16 | 整份 17 行乱稿粘贴入场 → 收起为 PASTED · 66 WORDS（= take 真实字数）→ 标题 + 5 行干净清单 → 画面内标注 A WORKFLOW, NOT A FEATURE. |
| 13 | 品牌卡 | 10 | We force you to write it down. / Give it sixty seconds · writeitdown.app |

方版拍数：8/8/10/8/8/8/10/8/12/6/16/8/14/10。新文案全部为这次写的自然英文（速打流按船皮给的种子原样保留，未加修饰句）；银幕文字无破折号；锚句全部落位（含 "So we force you to write it down."、倒计时只用产品真实字符串、终态 DRAFT GONE.）。

## 三、A&prime;、D 与终态（船皮 c/e）

- **A&prime;（第 5 镜）**：按四片任务验证过的做法，房间按录制像素几何重建（1280×720、纸 inset 32、Plex Mono chrome 16/13/11、Newsreader 26/41.6、草稿行中心 y 279.5 —— 从今日帧实测），与真实镜头同机位切换（zoom 1.85/2.45、fy 279.5，与第 4 镜完全一致）。词倒退**从尾词开始**（to... 先退，"I" 最后独留光标）。
- **D（第 8 镜）**：四片任务的 D 折纸形态移植到新草稿（纸面上有 "trying" 一角）。落点 = 空纸 + 大号 DRAFT GONE.（mono 600、alarm 色、letter-spaced）+ 产品真实报告行 `DRAFT WIPED - 0:48 UNUSED. TYPE TO RESTART.` + chrome（1:00 / 0 WORDS）——终态 unmistakable，且产品字符串原样保留。
- 两处均为**产品未实装的演绎**：第 5 镜画面内标注句、第 8 镜保留真实报告行、交付页表格加"演绎"标，交付页"诚实边界"一节再汇总一次。
- 与 firstmate 规格的两处偏差（均为帧检后修正）：(1) D 场景色不沿用"深一档"承接，而是**在剪切点直接回到 rest 色**——真实产品 wipe 后 200ms 即回 rest（room.js render() 的 cut 仅 200ms），且深 tan 纸叠深 tan 墙的折痕完全不可读；闪白本身由第 7 镜尾 9 帧真实 flash 承担。(2) A&prime; 演示加了画面内标注句（otherwise 观众会把演示误读为产品行为）。

## 四、速打流与 AI 收尾（船皮 f/h）

- 流打是**真实拍摄**：产品 5 行 zen 窗 + mask 渐隐是站点原样（site.css `#editor` 的 mask-image），旧句按产品本义淡出，"乱"是时间性的；整份 17 行乱稿在 AI 面板的粘贴气泡里完整可读。66 WORDS 与 take 结束态一致。
- AI 面板为通用样式（三窗点 + 纸卡 + 衬线正文），无任何真实品牌；整理结果从乱稿原材料提炼（"Call my mother." "New coffee." "Rain on the bin lid." "The name I keep not writing." "Still here. Still typing."）。第 12 镜画面内标注 **A WORKFLOW, NOT A FEATURE.**——影片不声称产品集成了 AI。
- ⌘C 中途复制是摆拍（产品的真实 COPY 在 kept 页），选取扫过的是真实纸面窗口，交付页标"演示"。

## 五、节奏与声音

- 放慢 = 整拍持有：品牌卡 8-12 拍（3.3-5.0s），纸面持有 12 拍（5.0s），A&prime; 10 拍，倒计时 10 拍，D 14 拍；每句银幕文字按手机字号可读两遍配速；唯速打流刻意快（末四行仍给到 0.4-0.9s/行）。
- 声音全部本地合成（`synth_sfx.py`，numpy → 48k 立体声 wav，**零下载、零授权采样**）：按键、impact、双向 whoosh、tick、纸团 crunch、低音 pad（倒计时）、落定长音、swish、pop、chime、deep 收尾、速打键盘流。音乐沿用 m676.mp3（Epical Drums 01，入点 = 音乐第 20 拍，13.291s）——**与 v6 同格网同入点，切点全在整数拍，同步由构造保证**。倒计时与 AI 段 music duck（0.3/0.5）。混音 mux.py 两遍 loudnorm → -14 LUFS / TP ≤ -2.6 dBFS / AAC 192k。

## 六、验收命令与结果（工作副本内，全部 exit 0）

1. `cd tpl && npx tsc --noEmit` → PASS（无输出）。
2. `ffprobe` 四条（上方表格数据）+ `-count_frames`：3674/3674/3327/3327 帧，H.264+AAC。
3. `python3 check_shots_v7.py`（CUTS/BRAND 更新为 Open7 格网）：
   `full-P/full-K: sampled=1837 violating=0; feed-P/feed-K: sampled=1664 violating=0; RESULT PASS`
4. `python3 audit_torn_v7.py`：full 两条各 flag 90 帧（1881-1886 = 产品真实 wipe 闪白；1933-2016 = D 场景折纸帧，满幅骨墙/纸面为场景设计色），feed 各 126 帧（同类）；拼图 `out/torn-*.png` 全部逐帧目验，**无撕裂瓦片**。
5. `python3 beatgrid_v7.py`（新脚本：检测成片音频 onset 对 145 BPM 格网的偏移）：
   `median-offset 83/83/85/85 ms，RESULT PASS`（onset 检测分辨率 10ms；混音入点与 v6 相同、切点全整数拍）。
6. `python3 audio_check_v7.py`（新脚本）：四个成片 × 20 个列时码全部非静音（RMS ≥ -21 dBFS，远高于 -50 哑线），loudness -14.3 LUFS / TP -2.3~-2.6 dBFS，`RESULT PASS`。
7. `python3 frames_v7.py`（新脚本）：逐拍截帧 + 接触印相，全部人工过目（含两轮渲染前后的对比审看）。
8. 抖动实测（v6 的 shake.py，SAD 匹配渲染帧）：full-P press@993 后逐帧 dx +16,-31,+44,-51,+36,-24,+12,-6，**峰值 |dx|=51 px @f997**（dy +13）；feed-P 峰值 27 px（= 51×1080/1920 量级）——与 v6 的 58/33 同级，落在船长要的 40-60px 档。
9. 交付页浏览器 QA（`qa/verify_html.mjs`，本机 Chrome；chrome-devtools-axi 因用户 Chrome 未开调试口不可连接，未重启用户浏览器，改用同一 Chrome 的 Playwright 驱动）：4 视频 `readyState=4`、1920×1080 / 1080×1080、61.23/55.45s，muted play 1.5s 推进至 0.74s，无页面错误；截图 `qa/desktop-top.png`、`qa/desktop-full.png`（1440）、`qa/mobile-top.png`（390）全部目验。

渲染配方（v6 已证）：`npx remotion render <comp> <out> --concurrency=1 --gl=swangle --browser-executable="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"`（本机 Chrome，无出网、未动 TLS）。四条共渲染三轮：首轮发现 A&prime; 退词方向反了（词表首词先隐）、二轮发现 D 场景页面容器 fy 硬编码 279.5（应为 360，与真实镜头剪切点连续）——都修后全量重渲染交付。

## 七、文案问题：g 是否取代 pending 的 landing 文案选择？

**不取代。** g 重写的是**影片**文案；`data/zd-wid-copy-opus/copy-options.html` 里待拍板的 A/B/C 是**落地页**（hero、deck、导航、报告字符串）替换表，评判标准不同（版式宽度、信任句、搜索摘要）。三套落地页文案与新影片语声一致（短句、直给、机器串原样），且影片锚句 "We force you to write it down." 仍是三套共用的 hero headline。**落地页 A/B/C 的选择仍待船长拍板**，本片不预设结论。

## 八、诚实边界（交付页亦有）

产品字符串一律未改，均来自今日真实录制：倒计时数字、KEEP TYPING OR THE DRAFT IS DELETED.、DRAFT WIPED - 0:48 UNUSED. TYPE TO RESTART.、66 WORDS、时钟。演绎/摆拍：A&prime; 倒退擦除、D 纸团、DRAFT GONE. 大字（报告行真实）、⌘C 中途复制、AI 对话面板——产品当前未实装；影片第 5/8/12 镜已在画面内标注，交付页逐镜加"性质"标。

## 九、给船长的备注与建议

- 若拍板其中一套落地页文案（A/B/C），落地动作与四片报告建议一致：文案落 `writeitdown/`、A&prime;/D 进 room.js 的 wipe 节拍、成片 remux 为正式 launch 片——均不在本任务范围。
- A&prime;/D 若要实装进产品，今日的两个演示场景（Open7.tsx 的 DemoRoom）可作规格参考：几何已对齐录制像素，词表与终态文案已定。
- 影片 61s 略长于 v6 的 38s，是放慢配速的直接代价；如需 30s 电视台版，第 0/1/3/6/9 卡可减 2-4 拍，故事结构不动。
- 渲染吞吐 ~0.46s/帧（并发 1 + swangle）；四条约 70 分钟/轮，后续改版请预留。

## 工作副本索引

`tpl/src/Open7.tsx`（新组件，CUTS/BRAND/文案/演示场景/ AI 面板全在此）、`tpl/src/Root.tsx`（注册 Open7FullP/K、Open7FeedP/K）、`rec/rec.mjs`（新增 v7、v7flow 两 run）、`rec/v7{,flow}.log`（帧锚点）、`synth_sfx.py`、`mux_v7.py`、`check_shots_v7.py`、`audit_torn_v7.py`、`beatgrid_v7.py`、`audio_check_v7.py`、`frames_v7.py`、`qa/verify_html.mjs`、`qa/*.png`、`render_all.sh`、`render-v7.log`。
