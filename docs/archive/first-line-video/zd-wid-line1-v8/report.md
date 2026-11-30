# Write It Down 首映片 · 第 1 镜 v8 交付报告（哥的六处修改 + 两轮返修，K 版）

任务 zd-wid-line1-v8（SCOUT）。船长原始意图基于 v7；firstmate 001.msg 更正：基底是 9 月 29 日 v6「no backspace」版（~/Desktop/writeitdown-no-backspace/full-K.mp4，38.07 s；工作副本 /var/tmp/2026-09-29-wid-nobksp/）。之后两轮返修（002/003.msg）：判词屏只留红字一行、第 5 项重开文案整体删除；v8 不再新增任何音效、音频与基底逐位一致；退格抖动逐帧复刻 jia 版。本报告交付最终态。早先按 v7 基底的工作已全部停止，仅其 v7 take（承接句 + 三点 + 退格）被复用为素材。

## 交付物

| 文件 | 规格 |
|---|---|
| `~/Desktop/writeitdown-line1-v8/full-K.mp4`（data/zd-wid-line1-v8/ 同份） | 1920×1080 · 38.066667 s · 2284 帧 · H.264+AAC |
| `~/Desktop/writeitdown-line1-v8/feed-K.mp4`（data 同份） | 1080×1080 · 21.516667 s · 1291 帧 · H.264+AAC |
| `~/Desktop/writeitdown-line1-v8.html` + 媒体文件夹 | 浅色单页中文交付页：两片内嵌可播、六处修改前后对比、第 4/5 项候选各 5 条实帧并排（默认条目加框标注）、诚实边界、验收摘要 |
| `data/zd-wid-line1-v8/contact-{full-K,feed-K}.jpg` | 全片接触印相（96/54 格，每 0.4 s 一格） |
| `data/zd-wid-line1-v8/frames/full-K-shotNN-*.png`（50 张）、`feed-K-*`（37 张） | 逐拍截帧（自交付 MP4 抽取，全部经人工目验） |
| `data/zd-wid-line1-v8/torn-*.png` | 撕裂审计旗标拼图（见下：全部为设计色，无撕裂） |
| 工作副本 `/var/tmp/2026-10-07-wid-line1-v8b/` | v6 基底 ditto：新组件 `tpl/src/Open8.tsx`、新录制 `rec/v8`（5147 帧）、音效 `synth_sfx_v8b.py`、混音 `mux_v8b.py`、全部验收脚本 |

P 版未动、未部署、未触碰线上站点与落地页；v7 输出原样保留。

## 一、六处修改（全部落在哥引用的时间点上）

逐点先核帧再动手（full-K.mp4 秒数）：

| # | 哥的指令 | v6 基底在引用秒的实际画面 | v8b 实现 |
|---|---|---|---|
| 1 | 0:07 纸面不得从零重打；保留 0:04 的帧，在其上补三个「.」，表达 but you just can_t | 0:07 = 第 4 镜起点，纸面特写从零重打「I k…」；0:04 = 宽景纸面「I keep trying to」已打完（正是要保留的帧） | 第 4 镜改为承接稿（v7 take f221 起，不重打），三个点逐拍打上（b17/18/19 = 7.04/7.45/7.87 s），句点即「写不出」的产品原声表达 |
| 2 | 0:13-0:14 同样不从零写；纸面已读「I keep trying to...」，退格尝试用 jia-full 0:04 的效果；返修：逐帧复刻抖动，每次按压都抖 | 0:13-14 = 退格镜（先从零重打再「get it down」再退格），旧效果 = ⌫ BACKSPACE 大键帽 + 58px 镜头抖动 | 承接稿直接进入退格演示（v7 take f486→f600，press 落 b33 = 13.65 s ✓ 在 13-14 窗内）；**逐帧复刻 jia-full.mp4 198-290 的实测抖动**：三次 ⌫ DELETE 按压（间隔 15 帧），按下瞬页面 (+3,-14)，每次按压后第 5-9 帧水平摆动 +16/-14/+15/-5/+8，保持 92 帧后瞬间回位；红边每次按压 12px 闪光回落 3px 渐橙 + BLOCKED.。v8 交付帧 SAD 实测：按下 (+3,-14)、摆动 +16/-14（n824/825/826 逐帧验）、回位 (0,0) - 与 jia 同幅度同节奏，对比图在交付页 |
| 3 | 0:17-0:18 文案改为 Finish it or lose it | 0:17-18 = 卡片「Keep typing, or your draft is gone.」（v6 第 8 镜 b40-44 = 16.55-18.20 s） | 同一卡片位换文案「Finish it or lose it.」，时位不变 ✓ |
| 4 | 0:19 纸面变两行「I keep trying to... / write something down but I never finish」，随后 3 2 1；正中给「稿没了」一行（2-3 候选） | 0:19 = 「 anyway」补打 + 静默；0:19.9-0:21.5 倒计时（firstmate 核帧 0:21 = 数字 1） | 新录制 take（详见二）：第二行真实打上（18.2-20.7 s），静默后真 warn + 3/2/1（21.2/22.0/22.9 s）+ 真抹除闪白（23.2 s）；紧接正片结构中点给出红字判词「Your draft is gone.」（23.3 s 起，压在真实抹除页上） |
| 5 | 0:21-0:22 切得太快看不懂，补一行点明「这是重开」（2-3 候选）；返修：判词屏只留红字，重开文案整体删除 | 0:21.5-22 = 抹除报告后立即已在打字（即哥说的太快的切） | 判词屏（返修后）：红字「Your draft is gone.」+ 角落时钟，仅此而已 - 灰色 Start typing.、重开芯片、抹除报告小字全部移除（报告/占位用纸色盖板覆盖，舞台化处理）；随后纸面自然清空、打字从原句首键自然开始，第 5 项文案按哥指示整个删除 |
| 6 | 之后的打字从既有稿句继续，速度略慢于现在，整体仍比 v7 紧 | 0:22 起 = 60 s 长会话蒙太奇（17.8:1 压缩）+ kept 页 | 重开先以可读速度重打两行原句（4.7:1，约 1.3 s），再接长段落跑到 0:00（12:1 蒙太奇）；收在真实 kept 页「You wrote it down. / 0:00 - 85 WORDS」。总长不变，尾段（kept 6 拍 + 卡 8 拍 + 收据尾 3 拍）比 v6 的 24 拍 kept 更紧 |

第 4/5 项候选：返修后第 5 项文案已整体删除（哥指示）；第 4 项候选保留 5 条实帧并排（影片默认第一条，含阻滞调研并入两条）：

- 红字判词：Your draft is gone.（默认，哥的原句）/ Gone. All of it. / Nothing saved. Gone. / You stopped. The draft is gone.（调研推荐）/ Silence wiped the page.

银幕文字无破折号；候选全部自然英文。

## 三之二、两轮返修（002/003.msg）

1. **判词屏净屏**：红字一行 + 角落时钟，其余全部移除（Start typing. 占位与报告行用纸色盖板覆盖，重开芯片删除）。盖板坐标实测自录制帧（Start typing. = page y268-292 x575-705；报告行 = page y594-602 x451-825；分隔线 = y642-649）。打字从 take 重开首键（f1295）自然开始。
2. **音频 = 基底逐位恢复**：v8 不再有任何新增音效；`mux_v8b_base_audio.py` 将基底成片音轨流复制到 v8 视频上，验收 = 解码 PCM MD5 一致（full: a8d5dc24432d8fe614da9fdcf814dfaa；feed: 981a15dfd46f26cb2fa8a51e0e718ffa），AAC 参数与基底相同（48 kHz 立体声）。原 ±40ms 键音对齐工作按哥指示完全停止。
3. **退格抖动逐帧复刻 jia**：实测 jia-full.mp4 198-290（见上表）；v8 交付帧 SAD 复测一致；对比条 shake-compare.png 在交付页与 data 目录。

## 二、新拍摄与素材

- **新 take `rec/v8`（5147 帧，今日录制，live writeitdown.app，Playwright 假时钟，seed 7）**：进房 → 打「I keep trying to」+ 三个点（f274/313/361）→ 回车 → 打「write something down but I never finish」（f659 完成，11 WORDS）→ 静默 → warn f959 → 数字 3/2/1 于 f966/1026/1086 → 抹除 f1139（与产品定时完全一致：warn+180）→ 报告页 → 重开 f1295：重打两行原句（f1737 完成）→ 长段落跑到 deadline f4895 → kept「You wrote it down. · 85 WORDS」→ COPY 点击。逐帧锚点见 rec/v8/v8.log。
- **v7 take 复用**（第 4/7 镜）：承接句 + 三点 + 退格段（f221-f600），录制于 10 月 5 日，与当前站点 chrome 逐项核对一致（时钟/字数/ESC 格式）。
- **open3 / v6 原素材**：第 2 镜（开场从零打字，哥未要求改动）原样保留。

## 三、结构与节拍（145 BPM 格网原样，整拍切点，总拍数不变）

full 92 拍 / feed 52 拍，与 v6 完全同长。切点（`tpl/src/Open8.tsx` CUTS）：

- full：4/7/4/7/4/4/10/4/6/6/7/12/6/8/3（v6 为 4/8/4/8/4/4/8/4/4/4/8/16/8/8；改动 = 第 2/4 镜各 -1 拍让给退格镜 +2、两行+倒计时 +4、抹除页说明 +3、蒙太奇 -4、kept 尾 -5，卡位时锚见上表）
- feed：4/4/4/4/2/2/6/2/6/6/4/4/4（v6 feed 原无独立蒙太奇镜，结构同型压缩）

音乐/SFX：按返修指示，v8 音频 = 基底成片音轨逐位恢复（解码 PCM MD5 一致），无任何新增音效；原 v8 合成音效脚本（synth_sfx_v8b.py）已停用，仅作痕迹保留。

## 四、诚实边界（交付页同文）

- 产品真实字符串一律来自今日真实录制：倒计时数字、KEEP TYPING OR THE DRAFT IS DELETED.、**DRAFT DELETED AT 0:43. TYPE TO START AGAIN.**、Start typing.、You wrote it down.、0:00 - 85 WORDS、时钟与字数。
- **发现（报告给哥）**：线上产品的抹除报告串已从 v6 时期的「DRAFT WIPED - 0:MM UNUSED. TYPE TO RESTART.」改为「DRAFT DELETED AT 0:MM. TYPE TO START AGAIN.」（仓库 writeitdown/room.js:33 同款）。v8b 用当前真串。
- 红字「Your draft is gone.」与芯片「BLANK PAGE. AGAIN.」为影片口吻演示叠加，产品不渲染这两行；抹除、报告、重开、续写全为真实产品行为。
- DELETE 键帽 + 边框 + BLOCKED. 为授权叠加（产品真实反馈 ±2px 抖动 + 警示描边已在录制帧内）；按哥要求采用 jia 效果并去掉 v6 的 58px 镜头抖动。

## 五、验收命令与结果（工作副本内，全部 exit 0）

1. `cd tpl && npx tsc --noEmit` → PASS（无输出；终态复跑 PASS）。
2. `ffprobe` 两条成片：full-K 1920×1080 + AAC · 38.066667 s；feed-K 1080×1080 + AAC · 21.516667 s；`-count_frames` 2284/2284、1291/1291。
3. `python3 mux_v8b_base_audio.py`：两片解码 PCM MD5 与基底完全一致（full a8d5dc…、feed 981a15…）· `RESULT PASS: base audio restored bit-exact`。
4. `python3 check_shots_v8b.py`（CUTS/BRAND 为 Open8 格网）：`full-K: sampled=1142 violating_frames=0; feed-K: sampled=646 violating_frames=0; RESULT PASS`。
5. `python3 audit_torn_v8b.py`：full-K 旗标 2 帧（1388-1389 = 真实抹除闪白，目验均匀洗色）；feed-K 旗标 478 帧 = 构图边距行（旗标行恒定 250-271/872-879，结构性）+ 抹除闪白，全分辨率逐帧抽查无撕裂。渲染 = 本机 Chrome、--concurrency=1 --gl=swangle（v6 已证路线）。
6. 抖动复测（SAD 逐帧，工作副本 out/v8c-*.png + 交付 mp4）：v8 deny 按下 (+3,-14)、摆动 +16/-14/+15、三次按压间隔 15 帧、92 帧回位 (0,0) - 与 jia 实测一致；对比图 `out/shake-compare.png`（交付页 02 节）。
7. `python3 frames_v8b.py`：逐拍截帧 + 接触印相，两片六处修改与两轮返修逐帧人工过目。
8. 交付页浏览器 QA（`qa/verify_html.mjs`，本机 Chrome）：2 视频 `readyState=4`、1920×1080/1080×1080、38.07/21.52 s，muted play 1.5 s 推进至 0.76 s，18/18 图片解码，无页面错误；截图 `qa/desktop-top.png`、`qa/desktop-full.png`、`qa/mobile-top.png`（390px）全部目验通过。

## 六、给哥的备注

- 若在交付页选定第 4 项的其他候选：改动 = Open8.tsx 一个默认常量 + 重渲染两条（约 25 分钟）+ 基底音轨重接；几何与节拍不动。第 5 项文案已删除，无需再选。
- 哥的时间点 0:21-22（重开说明）因内容量顺延约 1.5 s（见上表说明）；其余五处全部落在引用窗内。
- 第 5 镜「No backspace.」卡与第 5 镜「We force you to write it down.」卡按「非重剪」原则保留原位；哥的六处指令均未要求动它们。
- 早先 v7 基底的半成品在 /var/tmp/2026-10-07-wid-line1-v8/（含一份按 v7 结构的 Open8 草稿与一次作废录制），仅作痕迹保留，未进入交付。

## 工作副本索引

`tpl/src/Open8.tsx`（新组件：CUTS/BRAND/文案/deny 演示/判词与重开叠加/候选常量）、`tpl/src/Root.tsx`（注册 Open8FullP/K、Open8FeedP/K）、`tpl/src/common.tsx`（CLIPS 增 v7/v8）、`rec/rec.mjs`（新增 v8 run）、`rec/v8/v8.log`（帧锚点）、`synth_sfx_v8b.py`、`mux_v8b.py`、`check_shots_v8b.py`、`audit_torn_v8b.py`、`beatgrid_v8b.py`、`audio_check_v8b.py`、`frames_v8b.py`、`render_v8b.sh`、`qa/verify_html.mjs`、`qa/*.png`。
