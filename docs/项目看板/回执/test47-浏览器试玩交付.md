# test.47 浏览器试玩交付

2026-11-19 22:35 北京时间，原有 Sites 私有试玩地址发布成功。本机 5276 已切换到同一 test.47 包并读回主脚本与样式哈希。远程使用站点所有者的 ChatGPT 账号。 [本机继续原存档](http://127.0.0.1:5276/game/) · [远程试玩](https://zhongyi-trainee-test36.lipeng19940807.chatgpt.site/)

- 候诊先展示患者图与接诊卡。成长与进阶条件默认收起，展开可查看条件并去书房。320 像素、130% 字号和 390 像素实测顾小川脸部与接诊入口均在首屏。 [候诊回执](TCM-089-紧凑候诊.md)
- 已提交证候、治法都正确时，选方页显示病例方剂与理由。缺必要线索时标记证治参考并列实际缺项，选方由玩家确认。 [实装回执](TCM-085-证治正确后的选方推荐实装.md) · [独立验收](TCM-087-test47选方推荐与最终冻包独立验收.md)
- 治疗无效时，本次诊金与感悟各减半，向下取整。沈青禾一级无效从原约定40文和原可得8点，实收20文和4点。二级标准无效实收24文和4点。实测旧结案、实际入账、复盘、账本及拒写重试。 [实装回执](TCM-086-治疗无效奖励折减实装.md) · [独立验收](TCM-088-治疗无效收益独立验收.md)

以 test.46 翻页修复为基线，五类存储键恢复到普通试玩作用域，核对既有存档可读。独立双构建通过，440 项全量、选方专项 5 项、结算独立专项 5 项通过。最终包的 269 个文件共 99,299,323 字节，远程归档与最终 H5 逐文件一致。手机 TapTap 宿主待验，TapTap 干净自测包为 test.46。

| 项目 | 记录 |
| --- | --- |
| 最终 H5 | `formula-settlement-candidate-20261119/release/local-20261119-test47/game` |
| H5 ZIP | 97,139,025 字节，SHA-256 `55d4d18cd0e88b22ebcea0cfd70d6193f84b905504d36e9f2c4a330fa864de1e` |
| 远程归档 | `sites-test47-final.tgz`，97,145,917 字节，SHA-256 `9e5705e6bd94d28ad6cdcd5564a8a17533c1abf71824be3f3c2944dd5bded38b` |
| 最终脚本 | `index-7CDs6lIf.js`，SHA-256 `20c37ca128cd48cbe5b09760e920126c824b39957c3523a8f5f761b6a8e46b62` |
| 最终样式 | `index-Bqt6T0YY.css`，SHA-256 `481f359e130beaae6fdd8cdc4bd080ca6fd3826b01f0facecb6c750b2ea49e00` |
| 远程源码提交 | `de61738f526bc685a8181b3c0e8f7bcbfb739a12` |
| Sites 项目 | `appgprj_6afbea93ba1881918d01c6862b4af0cb` |
| Sites 版本 | `appgprj_6afbea93ba1881918d01c6862b4af0cb~appgver_55a706d23bc481919a4ed798d3c0acad` |
| Sites 部署 | `appgdep_6aff0925a5888191bc5be7b829aede5a`，`succeeded`，2026-11-19T14:35:30.197095Z |
| 本机回退 | `/tmp/tcm058.qa/final-archive-test39-backup-20261119` 指向旧 test.39 实体 |

 [最终 H5 ZIP](../../../formula-settlement-candidate-20261119/release/local-20261119-test47/tcm-test47-formula-settlement-compact-queue-game-root.zip) · [逐文件清单](../../../formula-settlement-candidate-20261119/release/local-20261119-test47/files.json)
