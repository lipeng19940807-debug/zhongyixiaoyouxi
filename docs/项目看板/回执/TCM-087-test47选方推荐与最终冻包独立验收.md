# TCM-087 test.47 选方推荐与最终冻包独立验收

2026-11-19。结论：本轮选方推荐通过独立验收，TCM-089 候诊布局附验通过。最终 `0.2.0-test.47` 已按总管授权切换 5276 同源入口。

实际原试玩仍运行 test.39，先只读核对其脚本与 SHA。随后按总管确认，改以最新磁盘 test.46（继承 test.45 单次诊疗规则）作本轮基线；没有将其他候选混入。test.46 的专用自测存储前缀不会进入正常升级 test.47。

基线在独立 58787 实走：沈青禾完成三轮问诊、望诊舌诊与切脉，提交正确证候治法，仍只列五方、不显示推荐。缺舌象、错误证法也同样无推荐。源码对 `casePlan` 整体清空推荐，加上旧 `qingheInquiry` 的必需线索判别，是正常首例无法看到推荐的原因。

| 验收点 | 独立实测结果 |
| --- | --- |
| 足据与真实三轮旧档 | 沈青禾完整真实旧档衍生分支显示“脾胃气虚 · 益气健脾”“推荐参考 四君子汤”。不会误要求三轮中未设的兼症问题，也没有默认选中方剂。顾小川和许知夏分别显示各自病例方向。 |
| 缺项与理由 | 缺舌象、缺问诊组时显示琥珀色“证治参考”，明列缺项，说明不代表方案已核对；不标足据推荐。理由展开只引用本次有效记录和病例已有对应规则，未补写事实。 |
| 错误及其他处置 | 错误证候、仅错误治法不产生推荐卡。已选观察不显示用药推荐。针灸仍有原入口，可进入选穴及返回方案选择。 |
| 候选顺序与自主选择 | 沈青禾五方仍按四君子汤、异功散、四物汤、益胃汤、八珍汤排列。推荐卡不代点、不提前写处方，仍可显式选异功散并进入加减。模型逐一核对全部八个已编写初诊病例的现有方剂规则与候选顺序。 |
| 只读、计分及拒写 | 推荐渲染、展开/收起和滚动前后主档原字节不变。原处方、临床评估和奖励状态未因此改变。实际选择方剂遇主档拒写，原档及备份均保留；恢复后重试只保存一次，刷新保留所选方，没有提前收诊金或写历史病案。 |
| 窄屏可读 | 390×844 与 320×640、130% 字号实际浏览器检查，无横向溢出。320 大字号中卡片可在原列表内滚动，缺舌象提示与理由可完整阅读。 |
| 候诊附验 | 390 与 320 大字号首屏均能看到顾小川完整脸部和接诊卡；患者卡排在默认折叠的升级提示前。展开升级说明不写档，去书房研读可达。满员档无患者卡，结束营业入口可达且不会提前推进日历。 |

测试使用隔离档：test.46 模型恢复既有真实试玩档，再经正常辨证提交生成完整、缺项、错误、观察分支；没有直接读取或修改用户在 5276 下的玩家档。最终推荐及候诊复验使用端口 58790，结算独验使用另一隔离端口 58789，二者静态实体完全相同。

独立核心 24/24、全量 440/440、推荐专项 5/5 通过，29 个保护运行时文件检查通过。全量后仅修正结算注释的 CSS 换行，以及 package-lock 两处 root 版本元数据（test.42→test.47）；业务 JS 字节未变。同步最终输入后重新双构建并复验窄屏，最终源码与独立冻结副本逐文件一致。结算规则、扣款与重试由 TCM-088 单独回执放行，本回执不重复归因。

最终冻结目录：`/Users/lipeng1/Desktop/中医练习生/formula-settlement-candidate-20261119/release/local-20261119-test47/game`。269 文件，解压共 99,299,323 字节；独立输出与 5276 宿主实体逐文件一致。

| 冻包校验 | 结果 |
| --- | --- |
| JS | `index-7CDs6lIf.js` · SHA-256 `20c37ca128cd48cbe5b09760e920126c824b39957c3523a8f5f761b6a8e46b62` |
| CSS | `index-Bqt6T0YY.css` · SHA-256 `481f359e130beaae6fdd8cdc4bd080ca6fd3826b01f0facecb6c750b2ea49e00` |
| 根目录 ZIP | `tcm-test47-formula-settlement-compact-queue-game-root.zip` · 97,139,025 字节 |
| ZIP SHA-256 | `55d4d18cd0e88b22ebcea0cfd70d6193f84b905504d36e9f2c4a330fa864de1e` |

5276 先核对旧 test.39 实体及主脚本，再原子切换；最终 JS、CSS 均 HTTP 200 且内容 SHA 匹配。回退链接 `/tmp/tcm058.qa/final-archive-test39-backup-20261119` 指向保留的旧实体。Sites 发布由总管处理，本回执不声称上传了 TapTap。

[最终足据390](/Users/lipeng1/Desktop/中医练习生/项目文档/项目看板/回执/证据-TCM-087-20261119/final-test47-full-390.png) · [最终缺项320大字号](/Users/lipeng1/Desktop/中医练习生/项目文档/项目看板/回执/证据-TCM-087-20261119/final-test47-missing-gap-320-large.png) · [最终候诊320大字号](/Users/lipeng1/Desktop/中医练习生/项目文档/项目看板/回执/证据-TCM-087-20261119/final-test47-queue-wind-320.png) · [最终候诊390](/Users/lipeng1/Desktop/中医练习生/项目文档/项目看板/回执/证据-TCM-087-20261119/final-test47-queue-wind-390.png)

[全量440项日志](/Users/lipeng1/Desktop/中医练习生/formula-settlement-candidate-20261119/release/local-20261119-test47/verification/all.log) · [独立推荐专项](/Users/lipeng1/Desktop/中医练习生/formula-settlement-candidate-20261119/release/local-20261119-test47/verification/model.log) · [推荐浏览器日志](/Users/lipeng1/Desktop/中医练习生/formula-settlement-candidate-20261119/release/local-20261119-test47/verification/recommendation-browser.log) · [候诊浏览器日志](/Users/lipeng1/Desktop/中医练习生/formula-settlement-candidate-20261119/release/local-20261119-test47/verification/queue-browser.log) · [最终静态清单](/Users/lipeng1/Desktop/中医练习生/formula-settlement-candidate-20261119/release/local-20261119-test47/files.json) · [同源切换回读](/Users/lipeng1/Desktop/中医练习生/formula-settlement-candidate-20261119/release/local-20261119-test47/verification/local-port-release.log)

本轮为桌面浏览器移动触控模拟。TapTap 手机实机手感仍由用户实际试玩确认。
