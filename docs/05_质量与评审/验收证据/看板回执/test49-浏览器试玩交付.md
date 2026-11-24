# test.49 浏览器试玩交付

2026-11-19 23:25 北京时间，Sites 私有试玩发布成功。原本机 5276 入口已切换最终 test.49，主脚本和样式读回一致。 [本机继续原存档](http://127.0.0.1:5276/game/) · [远程试玩](https://zhongyi-trainee-test36.lipeng19940807.chatgpt.site/)

教学人物图的两只眼下是同一个观察目标，旧判定要求圈中心落进任意一个窄目标框。同截图比例的圈包含双侧眼下，但圈心落在两框之间，真实操作可复现误报。新版按有效椭圆覆盖与尺寸核对，窄、过大、偏位分别给出标记编号，可从旧圈内部重新画。既有圈和描述按原记录保留，正式病例的观察计分继续按原规则。 [原因、实装与效果稿](TCM-094-教学人物圈选定位修复.md)

独立双构建通过，456 项全量回归。桌面 1280 与 320、390 像素触控的同图宽圈均成功，2 倍缩放坐标通过。另验了双圈反馈、旧确认和错误描述保留、明确重圈、空白/窄圈/过大圈、保存拒写重试、教学记录隔离及正式望诊转舌象。冻结后只为撤销行为追加测试断言，最新专项 6/6 通过，生产文件哈希无变化。

| 项目 | 记录 |
| --- | --- |
| 冻结 H5 | `observation-hit-candidate-20261119/release/local-20261119-test49/game`，269 文件，99,315,215 字节 |
| H5 ZIP | 97,146,644 字节，SHA-256 `69514dba51b9e0ca9157ff8af5cfcdca932de89146cdfce9331ed8d36366e293` |
| Sites 归档 | `sites-test49.tgz`，97,153,551 字节，SHA-256 `fa251294ab4156a3b0668177ae84d499906848b5fa8b26bc83422ead996bdede`，静态内容与冻结 H5 逐项一致 |
| 主脚本 | `index-DuT8udgf.js`，SHA-256 `0999f0ab1ea61a2de4a682caefdac56e9139e3278be4e133738d799d089e4939` |
| 样式 | `index-BW9F3abe.css`，SHA-256 `a252b8032af0ada4a1978b815d39df51f6ae3462a3a4f2ff33e4272a55627fcb` |
| 本机运行镜像 | `/Users/Shared/CodexGamePreviews/tcm-test49`，与独立冻结版逐文件一致 |
| 本机旧包保留 | `/tmp/tcm058.qa/final-archive-test48-backup-20261119` |
| Sites 源码提交 | `6775bbafd5ca2a2030976062a11e652364ac149d` |
| Sites 项目 | `appgprj_6afbea93ba1881918d01c6862b4af0cb` |
| Sites 版本 | `appgprj_6afbea93ba1881918d01c6862b4af0cb~appgver_8dc0a497f1fc81919970882a41fd21f5` |
| Sites 部署 | `appgdep_6aff14db63ac8191943d699074458ae6`，`succeeded`，2026-11-19T15:25:23.872085Z |

远程地址使用原有 ChatGPT 账号登录权限。本轮验收覆盖桌面浏览器与触屏模拟，TapTap 真机待验。 [独立验收与截图](TCM-095-望诊圈选独立调查与验收.md) · [最终 H5 ZIP](../../../observation-hit-candidate-20261119/release/local-20261119-test49/tcm-test49-observation-hit-game-root.zip)
