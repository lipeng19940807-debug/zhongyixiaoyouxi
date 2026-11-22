# test.48 浏览器试玩交付

2026-11-19 23:00 北京时间，原有 Sites 私有试玩地址发布成功。本机 5276 已切换同一最终包，主脚本和样式已读回校验。远程使用站点所有者的 ChatGPT 账号。 [本机继续原存档](http://127.0.0.1:5276/game/) · [远程试玩](https://zhongyi-trainee-test36.lipeng19940807.chatgpt.site/)

- 八纲每组点选即提交。保存成功后即时反馈并锁定，待辨同样只提交一次。补证、回看、刷新与退出续诊均保留答案。保存失败可以重试。 [八纲实装](TCM-090-八纲单次提交实装.md) · [八纲独立验收](TCM-091-test48八纲首次提交锁定独立验收.md)
- 新结案显示四诊 20、八纲 30、证候治法 20、处置 30。分项相加得到综合分，方药分拆为选方、配伍、剂量各 10。首页与复盘读同一次保存。 [评分实装与效果稿](TCM-092-结案综合评分与分级推演实装.md)
- 游戏症状推演按匹配程度及病例上限分档，和综合分分别显示。沈青禾只错一组八纲实际为 92.5 分及 65% 改善，错方仍得 70 分并进入无效半额结算。许知夏满分仍只改善 25%。 [结算独立验收](TCM-093-综合诊疗评分独立验收.md)

最终独立双构建通过，450 项全量回归、八纲专项 6 项和评分专项 7 项通过。实走小屏大字、错轴锁定到选方结案、实际入账、复盘、刷新、旧案和拒写重试。最终 269 个 H5 文件共 99,312,460 字节，Sites 静态内容逐项一致。本轮为浏览器试玩，TapTap 真机待验。

| 项目 | 记录 |
| --- | --- |
| 最终 H5 | `axis-lock-candidate-20261119/release/local-20261119-test48/game` |
| H5 ZIP | 97,142,899 字节，SHA-256 `0909fa532ae4c9af52c390d69bd9358d6d22359268e7a631ede886c779c67661` |
| Sites 归档 | `sites-test48.tgz`，97,149,962 字节，SHA-256 `171ff6d85974857620f9ee119149e2e0d5e154c475648aa8be0dbd03ffed0309` |
| 主脚本 | `index-HSgOSmO2.js`，SHA-256 `660c29a2897c84c4fd5ec39f0b884e5fbee87cbbaf45f26e3b38111f327b5bff` |
| 样式 | `index-CllDr3BF.css`，SHA-256 `7822366dc581940de8b560bb12bd335bb259a9daf7bf36aa3da0c8f3a35b63a8` |
| Sites 源码提交 | `917945dfa0fc0f60be9d2364d76ce2db8ffed86b` |
| Sites 项目 | `appgprj_6afbea93ba1881918d01c6862b4af0cb` |
| Sites 版本 | `appgprj_6afbea93ba1881918d01c6862b4af0cb~appgver_3808b407132081918685e5123f5edf4b` |
| Sites 部署 | `appgdep_6aff0eeebbc481919452e9169a8e77b7`，`succeeded`，2026-11-19T15:00:10.898990Z |
| 本机旧包保留 | `/tmp/tcm058.qa/final-archive-test47-backup-20261119` 指向 test.47 静态包。新保存的 v3 分数需使用 test.48 或后续兼容版读取。 |

[最终 H5 ZIP](../../../axis-lock-candidate-20261119/release/local-20261119-test48/tcm-test48-axis-lock-comprehensive-score-game-root.zip)
