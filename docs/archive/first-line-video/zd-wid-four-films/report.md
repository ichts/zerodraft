# 四条成片交付报告：甲 克制真实 × 乙 后果先行

任务：zd-wid-four-films（SCOUT）。船长官话「都做出来 让我看看」。本报告是索引；可视对比本体在两份离线 HTML（桌面 + data），四条 H.264/AAC MP4 可在 file:// 直接播。

## 交付物

| 文件 | 规格 | 位置 |
|---|---|---|
| `films/index.html` | 对比页：甲乙各 16:9+1:1，文案表、片上字幕表、同拍对照、制作与诚实声明 | `data/zd-wid-four-films/films/` 与 `~/Desktop/Write It Down - Four Films/`（两份完整拷贝） |
| `jia-full.mp4` / `yi-full.mp4` | 1920×1080 · 27.83s · H.264/AAC | 同上两处 |
| `jia-feed.mp4` / `yi-feed.mp4` | 1080×1080 · 20.57s · H.264/AAC | 同上 |
| `films/frames/` | 44 张真实截帧（每片 10–12 个叙事节拍，全部 ffmpeg 从交付 MP4 抽取） | 同上 |
| `verify-delivery.py` | 验收脚本（双份交付：四 MP4 codec/分辨率/比例/时长、index 相对链接、海报存在且非零） | `data/zd-wid-four-films/verify-delivery.py` |
| `mux_four.py`, `extract_frames.py`, `mux.py` | 可复现的混音与截帧脚本 | `data/zd-wid-four-films/` |
| `qa/` | 浏览器审阅截图（桌面 1440、窄视口 390、逐片五节拍 review 条带） | `data/zd-wid-four-films/qa/` |

验收命令：`python3 /Users/ichts/firstmate-homes/first-line/data/zd-wid-four-films/verify-delivery.py` → `ALL CHECKS PASSED (exit 0)`（桌面与 data 两份都过；ffprobe 明细见脚本输出，qa/verify-final.txt 有一次完整运行的留存）。

## 两套的落点（不代选）

- **甲 · 克制真实**：擦除 A'（字从最后一个词倒退回第一个词，独留光标，落真实 `DRAFT WIPED - 0:43 UNUSED. TYPE TO RESTART.`）。文案选了 **Set B**（「Write it down. Don't stop.」+ 三条规则写在门口），在页内写明；A 微调被放弃的理由也写明了（B 的三规则与影片三幕一一对应，且自带去紫底方向）。全片真房间，字幕 mono 印在纸上。
- **乙 · 后果先行**：擦除 D（纸折成多面纸团，数字 1 落地时掷出，深一档剪切接住）。文案 **Set C**（「Keep typing or lose it.」），第一秒冷开场直接落在真实红字上。套装那句话（LOST.）与掷纸同镜落地（帧 662 起，掷出 662–676，剪切 676）。
- 两套从拒绝镜起共用同一格拍表（同一骨架、同一 145 BPM 底、同一真实录制、同一键帽拒绝镜、同一结尾结构），差别集中在开场与擦除——正是船长要对比的两个变量。

## 与 bench 缺口清单的对应

- 「前两秒说完后果」：甲 0–1.65s 三规则字幕（B 的 door deck），乙 0.0s 红字+LOSE IT。
- 「失去发生在同一镜」：甲 11.27s 判决+文案同镜；乙 11.03–11.27s 掷纸+LOST 同镜。
- 「砍紫底插卡、字幕叠纸」：两套零紫底；甲字幕纸色衬底印在画面内，1:1 因画幅保留顶部 WRITE_IT_DOWN 色带、字幕仍在画面下缘纸上。
- 「产品镜不重复同一句」：开场两句后即进事件；蒙太奇只保留一句 FINISH THE MINUTE.。
- 「钉点音效」：拒绝三击、倒计时 tick×3、擦除 impact（乙加 whoosh）、保留 deep、COPY click；音乐入点与 open5 相同（m676.mp3 beat 20，loudnorm -14 LUFS，true peak ≤ -2.5 dBFS）。
- 「结尾只留动作和域名」：结尾卡 = 一句 + 域名 CTA（START/TRY THE SIXTY SECONDS · WRITEITDOWN.APP），无口号复念。

## 保留的真实与演绎边界（页内也有）

- 产品字符串一律未改：房间报告、12 WORDS、时钟、保留页 You wrote it down. / COPY TEXT 都是真实录制或按录制几何重建（1280×720 视口、纸 inset 32、Plex Mono 16/13/11px、Newsreader 26/41.6）。
- A' 与 D 是产品尚未实装的艺术演绎（与 wipe-options 同语言）；甲的 A' 场景按录制像素几何重建并与前后真实镜头同机位切换，乙的 D 保留研究片折面形态（origami 感，船长已接受）。
- No backspace 镜沿用 open5 已授权键帽+边框+现有镜头，未重做（该镜另有工人负责）。

## 方法与证据

- 制作：open5 的 Remotion 工程（tpl，含 5145 帧真实录制与字体）拷入本任务 scratch `/var/tmp/2026-09-29-wid-four-films/`；新增 `src/FourFilms.tsx`（RoomScene 按录制几何重建 + 两条声音）与 `src/FourEndCards.tsx`；`npx tsc --noEmit` PASS；`npx remotion render` 四条无声片（渲染浏览器用本机 Playwright headless shell，未关闭 TLS 验证、未下载渲染器——首次渲染报 TLS 证书错误，诊断为 Remotion 尝试下载 chrome-headless-shell，改用 `--browser-executable` 指向本机可信浏览器）。
- 混音：`mux_four.py`（绝对帧号 cue 表），`mux.py` 两遍 loudnorm。
- 截帧：`extract_frames.py` 从最终 MP4 抽取全部海报帧。
- 浏览器审阅：chrome-devtools-axi 打开桌面 `file://` HTML，四视频 `play()` 均推进（currentTime 增长、paused=false、videoWidth 1920/1080）；截图 `qa/desktop-top/mid/yi/yi2/compare-final.png`（1440×900）、`qa/mobile-top/mid.png`（390×844）；逐片五节拍 review 条带 `qa/review-*.png`（开场/拒绝/倒计时/擦除/结尾全部人工过目）。
- 过程修正（有 firstmate 指令参与）：分支链整链重写为升序区间；A' 词退场只属甲；LOST 字幕提前到掷出帧使「字与动作同镜」真实成立（发现过程：672/542 帧抽取缺字幕 → 源码 replace 静默未命中 → 精确 edit → 重渲染 silent3 → mux 明确指向 silent3）。第一版 mux 曾因大小写文件名和 symlink 未生效而用错输入，均已修正并全量重做。

## 未验风险

- 音效响度只做了节目级峰值/响度校验（ebur128 true peak ≤ -2.5 dBFS），未做逐 cue 听感审听。
- 1:1 版的顶部色带 + 底部字幕是 open5 feed 的既定版式延用，非甲乙分歧变量；若船长对 1:1 也要求无色带，需再排一版。
- Windows/非 Chrome 浏览器的 file:// 播放未测（本机 Chrome 与 headless shell 已验）。
- 「D 折纸=origami」的观感船长已接受，但成片速度（crush 0.6s）比 4s 研究片快，最终节奏以成片为准。

## 建议

若船长拍板其中一套，落地动作是：把该套的文案套装落到 `writeitdown/`（Set B 或 C 的替换表已在 `data/zd-wid-copy-opus/copy-options.html` 成表）、把对应擦除实现进 `room.js`/`demo.js` 的擦除节拍、再把成片 remux 为正式 launch 片。这些是后续工作，不在本任务范围。
