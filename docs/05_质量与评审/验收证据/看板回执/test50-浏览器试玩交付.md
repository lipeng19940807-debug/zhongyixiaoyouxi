# test.50 浏览器试玩交付

2026-11-19 23:47 北京时间，Sites 私有试玩发布成功。本机 5276 已切换 test.50，原地址和存档继续使用。 [本机试玩](http://127.0.0.1:5276/game/) · [远程试玩](https://zhongyi-trainee-test36.lipeng19940807.chatgpt.site/)

处方与综合诊治分别核对。同一病例给出同样的正确处方，患者获得同样的改善幅度、见效与恢复时间。漏诊、八纲、证候和治法失误继续照实扣分。许知夏漏做人物望诊时为 95 分，正确方药仍达到该病例的改善上限 25%，第 5 个游戏日见效。沈青禾八纲或证治误判时，正确处方仍在第 3 个游戏日见效、第 8 个游戏日恢复。 [开发回执](TCM-096-处方效果与诊断评分分离实装.md)

独立双构建和 461 项回归通过。实走 18 组浏览器结案，核对了漏诊、误判、两类有据加减、错误方药、剂量档、诊金、感悟、复盘、旧案和拒写后重试。既有封存结果和实收按原记录读取。 [独立验收与截图](TCM-097-处方药效与诊断得分分离独立验收.md)

| 项目 | 记录 |
| --- | --- |
| 冻结 H5 | `prescription-outcome-candidate-20261119/release/local-20261119-test50/game`，269 文件，99,316,236 字节 |
| Sites 归档 | `sites-test50.tgz`，97,151,950 字节，SHA-256 `63b00b4fd61a73b5bd929ab820413f94138ebc7e2b4814b4f8ee334d1932f4dc`，静态内容与冻结 H5 逐项一致 |
| 主脚本 | `index-3VT3dasa.js`，SHA-256 `da64e74b5396435dba7b30e09a48649a9d3b52ad08be04b133999448769a74f4` |
| 样式 | `index-BW9F3abe.css`，SHA-256 `a252b8032af0ada4a1978b815d39df51f6ae3462a3a4f2ff33e4272a55627fcb` |
| 本机镜像 | `/Users/Shared/CodexGamePreviews/tcm-test50`，与独立冻结包逐文件一致 |
| 本机旧版备份链接 | `/tmp/tcm058.qa/final-archive-test49-backup-20261119` |
| Sites 源码提交 | `2ae957a2700954e7bdc21366c1e4685257ed8d68` |
| Sites 版本 | `appgprj_6afbea93ba1881918d01c6862b4af0cb~appgver_492c9cbe0b788191b960c883976a4465` |
| Sites 部署 | `appgdep_6aff1a14d1b881918baee563176f739c`，`succeeded`，2026-11-19T15:47:40.173365Z |

远程沿用原账户权限。验收覆盖浏览器和手机尺寸触屏模拟，TapTap 真机待验。
