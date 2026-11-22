# test.53 浏览器试玩交付

2026-11-20 00:40 北京时间，Sites 私有试玩发布成功。本机也已切换同一包体，原地址和存档继续使用。 [本机试玩](http://127.0.0.1:5276/game/) · [远程试玩](https://zhongyi-trainee-test36.lipeng19940807.chatgpt.site/)

读完名医漫画自动返回目录时，到账提示保留在可见位置。实测从目录后排进入程莘农和皇甫谧的故事，读完后恢复目录，追加滚动后的提示仍可见。首次读完发放 20 医术经验，重读显示实际已读状态。test.52 的望诊保全、漫画保存重试和 test.50 的处方疗效规则随本版交付。 [可见性回执](TCM-104-漫画到账回执可见性.md) · [test.52 交付回执](test52-浏览器试玩交付.md)

独立双构建、核心 24 项与全量 475 项通过。320、390 像素浏览器模拟复测目录后排、自动返回、滚动和重复阅读，130% 大字下确认实际绘制。程书宁连续圈选、沈青禾处方与复盘烟测通过。84 页原漫画与 test.52 逐项一致。 [独立验收与截图](TCM-104-漫画到账回执独立验收.md)

| 项目 | 记录 |
| --- | --- |
| 冻结 H5 | `comic-receipt-candidate-20261120/release/local-20261120-test53/game`，269 文件，99,240,304 字节 |
| Sites 归档 | `sites-test53.tgz`，97,131,764 字节，SHA-256 `e94c20532697d1849f3f5880272a28012e352242328f25fe5354ea066a3d8048`，静态内容与冻结包逐项一致 |
| 主脚本 | `index-DaN59FpL.js`，SHA-256 `bb68793d2c1b36f4e31ebb244600b56a6844f3b5e39743681c867790bdb1b117` |
| 样式 | `index-C2pQHTlk.css`，SHA-256 `d01b1b0aeefbacd5e7f8730a483f1e74bfa72024b0ea2616efd6eb602c22ac96` |
| 本机镜像 | `/Users/Shared/CodexGamePreviews/tcm-test53`，与独立冻结包逐项一致，原地址 HTTP 200 读回脚本及样式匹配 |
| 本机旧版备份链接 | `/tmp/tcm058.qa/final-archive-test52-backup-20261120` |
| Sites 源码提交 | `afefac4e95a5fc0dafe04e16a4ff120e3340b9f0` |
| Sites 版本 | `appgprj_6afbea93ba1881918d01c6862b4af0cb~appgver_a17c493163b48191b9566f3077205563` |
| Sites 部署 | `appgdep_6aff266882748191a1b3eff847ec460e`，`succeeded`，2026-11-19T16:40:18.909571Z |

远程沿用原账户权限。验收覆盖桌面和手机尺寸浏览器模拟，TapTap 真机待验。
