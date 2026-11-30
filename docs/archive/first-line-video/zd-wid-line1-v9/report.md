# Write It Down 第 1 镜 v9 交付报告

## 交付物
- `~/Desktop/writeitdown-line1-v9/full-K.mp4`：1920x1080，38.066667 s，2284 帧，H.264+AAC（data/zd-wid-line1-v9/ 同份）
- `~/Desktop/writeitdown-line1-v9/feed-K.mp4`：1080x1080，21.516667 s，1291 帧
- `~/Desktop/writeitdown-line1-v9.html`：对比页（成片、三个反思版本、v8/v9 同刻对比、扫描摘要），已用本机 Chrome 截图目验
- 工作副本 `/var/tmp/2026-10-08-wid-line1-v9/`（tpl/src/Open8.tsx、rec/rec_v9.mjs、v9/scan_band_edges.py 等）。P 版未动，未部署，v8 原件未改。

## 一、棕色横带（第 2 条）
复现：在 v8 full-K / feed-K 全帧上扫描四边的墙色（#d8d2c3，容差 7，一行 >60% 采样点为墙色即计入）。v8 帧 27 s、4 s 的对比图在 Desktop 页，墙面带肉眼可见。

v8 扫描结果（band-scan-v8-*.txt）：
- full-K：2284 帧中 1167 帧有带。帧 99-272（最大 28 px）、1092-2010（最大 122 px）、2210-2283（最大 48 px）。
- feed-K：1291 帧中 597 帧有带。帧 99-198（最大 212 px）、695-1191（最大 272 px）。

根因（Open8.tsx 头注释）：v8 的录屏视口是 720 px 高，纸面是视口减去固定 32 px 边距，只有 655 px 高，不满 16:9。镜头缩放 1.04 / 1 / 0.86 无法既盖满 1080 输出行又不出纸，纸外的墙面就露出来。这不是遮盖能解决的，是镜头几何问题。

修复：所有素材改用 1280x748 重录（纸面 1215x683，16:9），宽幅镜头缩放 1.06、方幅 1.60，焦点在纸面中心（CAM 常量），镜头不再能离开纸面。重录用同一 seed 7，v8 的所有帧锚点原样复现（220/274/313/361/400/659/959/1139/1295/1737/4895），因此节拍、切点、总长不变。

修复后重扫（band-scan-v9-*.txt，脚本 scan_band_edges.py）：
- full-K：frames=2284，frames_with_wall_band=0，RESULT PASS
- feed-K：frames=1291，frames_with_wall_band=0，RESULT PASS

## 二、重开段改写（第 3 条）
- 影片用版本 1：`I read somewhere this is called writer's block.` / `Maybe I keep fixing the sentence before I finish it.`，随后一段继续写的正文（边写边改的自述，到 0:00），替换了 v8 的 "Okay, starting over." 段落。两行旧稿留在纸上当上下文，随打字淡出。
- 版本 2、3 为文字稿并排放在 Desktop 页（仅版本 1 为实录帧；换版本需重录一次，锚点不动）。依据 data/zd-wid-block-research/report.md 的边写边改 / 过早编辑（Elbow 1973、Rose 1984）；第一人称口语短句，无治疗或诊断腔。该打字内容是演示脚本，不是产品功能。
- 总长保持 38.07 s / 21.52 s，未压缩其他部分。退格抖动仍为 3 次，未动。

## 三、验收（工作副本内）
1. `cd tpl && npx tsc --noEmit`：exit 0，无输出。
2. ffprobe：full-K h264 1920x1080 38.066667 s 2284 帧 + aac；feed-K h264 1080x1080 21.516667 s 1291 帧 + aac。
3. `python3 mux_v9_base_audio.py`：full PCM md5 a8d5dc24432d8fe614da9fdcf814dfaa = 基底；feed 981a15dfd46f26cb2fa8a51e0e718ffa = 基底；`RESULT PASS: base audio restored bit-exact`。无新增音效。
4. `python3 check_shots_v9.py`：full-K sampled=1142 violating=0；feed-K sampled=646 violating=0；RESULT PASS。注：脚本里“品牌镜背景稳定”检查沿用了旧索引（full 写 13、feed 写 12，而当前品牌镜是 14 / 13），导致它把第 13 镜（动态纸面）误判为 moving background；已改为 14 / 13 后通过。这是脚本 bug，不是影片问题。
5. `python3 audit_torn_v9.py`：full-K 旗标帧 1388-1389，feed-K 旗标帧 991-992，均为真实抹除闪白（均匀洗色，目验无撕裂）。
6. 抽帧目验：full-K 在 4.5/8.5/19.5/22.5/24.5/26/28.5/30/33/36/37.5 s，feed-K 在 3/8/12/14/16/19/21 s 抽出逐一过目：纸面铺满无带，倒计时 2、判词红字「Your draft is gone.」、反思行打字、kept 页「You wrote it down. / 101 WORDS」、结尾卡均正常。
7. Desktop 页用 Chrome 无头截图目验：两片可见，三版本卡片、前后对比图均正常。
8. 渲染：本机 Chrome，--concurrency=1 --gl=swangle。

## 四、说明与风险
- kept 页字数由 85 变为 101 WORDS（新反思正文更长），为真实产品数字。
- 方幅镜头缩放 1.60 会裁掉角落的 chrome，换取“无带”规则，时钟在所有宽幅镜头里都保留。
- 版本 2、3 未录制实帧；若选其中之一，需改 REFLECTIONS 默认索引 + 重录 + 重渲染 + 重接基底音轨。
