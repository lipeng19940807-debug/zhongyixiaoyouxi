# TCM-091 test.48 八纲首次提交锁定独立验收

2026-11-19。结论：八纲单次提交功能可放行。最终合并 `test.48` 已完成独立双构建、450 项全量及本回执列出的实际浏览器路径测试，按总管授权更新 5276。

基线是正在 5276 运行的 test.47，先只读核对脚本和 SHA；再以同一冻结包在独立 58791 复现：选“表”显示判断有误后，仍能选“里”变为正确，当前值与首次值分离。全过程没有读取或修改用户同源玩家档。

先以 TCM-090 锁定版预验补证、退出续诊等路径。待 TCM-092 综合评分代码与测试冻结后，重新独立复制整个候选，最终八纲浏览器验收在 58795，综合评分独验在另一隔离 origin 58794，均指向同一最终静态实体。

| 验收点 | 最终结果 |
| --- | --- |
| 初错、正确、待辨 | 每组成功保存后，当前组所有选项禁用，已选项标锁与“已提交”。错误显示判断有误，正确显示判断正确，待辨显示未作判断。不能利用对错反馈再选答案。 |
| 各组独立 | 已提交表里不妨碍寒热、虚实和阴阳继续作答。模型逐组遍历所有合法首答，验证覆盖、删除或从其他路由提交都无法改变已保存值。 |
| 汇总与回看 | 四组汇总保留选择和反馈，文案明确只可回看。点击任何组可查看依据及原选择，不重新开放选项。320×640、130% 字号无横向溢出；390×844 选项和锁定反馈可读。 |
| 补证 | 实际从八纲进入缺失舌象补证，收好两处原观察后返回。舌象依据变齐，已提交的错误“热”仍锁定，首次记录也保留。补证没有代改判断。 |
| 刷新、退出续诊 | 实际从八纲依次返回问诊、候诊和医馆，再点击继续接诊，仍保留锁定选择。刷新及模型暂存续诊同样不重置。 |
| 旧存档 | 旧档已保存“里”、首次历史为“表”时，保留当前“里”并锁定，不悄悄回退首次错误。未提交的其他组仍可继续，历史病案不被改写。 |
| 保存失败 | 主档拒写时，原档与备份保持原字节，界面没有提前显示本次锁定成功。恢复写入并重试后才锁定；首次记录只保存一份。 |
| 首答实际计分 | 模型实际结案：新错一组不能改正，八纲 22.5/30；旧档已改正但首次错误的新结案保留半分，v3 为 26.25/30（旧 v2 精度为 26.2，不重算旧封存报告）。另实际操作 UI：错一组锁定后走到选方结案，屏幕和存档均为八纲 22.5/30、综合 92.5/100，刷新不变。 |
| 后续处置 | 320 大字号实走四组提交→证候→治法→选方推荐。原针灸入口、返回方案、继续观察均可达，八纲选择保持锁定。 |

独立核心 24/24、全量 450/450、八纲模型专项 6/6 通过，保护运行时 29 个文件检查通过。Sites 与相对路径 H5 均独立构建成功，构建前后与发布前源码清单一致。最终静态文件与宿主逐文件一致。综合评分的完整矩阵另见 TCM-093，不将本回执的八纲验收扩大成所有病例医学结论。

| 最终冻包 | 校验 |
| --- | --- |
| 静态目录 | `/Users/lipeng1/Desktop/中医练习生/axis-lock-candidate-20261119/release/local-20261119-test48/game` |
| 文件与体积 | 269 文件，解压 99,312,460 字节 |
| JS | `index-HSgOSmO2.js` · SHA-256 `660c29a2897c84c4fd5ec39f0b884e5fbee87cbbaf45f26e3b38111f327b5bff` |
| CSS | `index-CllDr3BF.css` · SHA-256 `7822366dc581940de8b560bb12bd335bb259a9daf7bf36aa3da0c8f3a35b63a8` |
| 根目录 ZIP | `tcm-test48-axis-lock-comprehensive-score-game-root.zip` · 97,142,899 字节 |
| ZIP SHA-256 | `0909fa532ae4c9af52c390d69bd9358d6d22359268e7a631ede886c779c67661` |

5276 原子切换前核对旧 test.47 主脚本与 SHA；切换后 JS、CSS 均 HTTP 200 且内容 SHA 匹配。旧实体 `/private/tmp/tcm087-final/final-archive` 保留，回退链接 `/tmp/tcm058.qa/final-archive-test47-backup-20261119`。Sites 发布由总管处理，本回执不声称上传 TapTap。

[错误首答锁定390](/Users/lipeng1/Desktop/中医练习生/项目文档/项目看板/回执/证据-TCM-091-20261119/test48-wrong-locked-390.png) · [四组汇总320大字号](/Users/lipeng1/Desktop/中医练习生/项目文档/项目看板/回执/证据-TCM-091-20261119/final-test48-correct-four-320-large.png) · [补证后仍锁定320](/Users/lipeng1/Desktop/中医练习生/项目文档/项目看板/回执/证据-TCM-091-20261119/final-test48-after-supplement-320.png) · [真实首错结案计分390](/Users/lipeng1/Desktop/中医练习生/项目文档/项目看板/回执/证据-TCM-091-20261119/final-test48-first-wrong-settlement-score-390.png)

[450项全量日志](/Users/lipeng1/Desktop/中医练习生/axis-lock-candidate-20261119/release/local-20261119-test48/verification/all.log) · [独立6项专项](/Users/lipeng1/Desktop/中医练习生/axis-lock-candidate-20261119/release/local-20261119-test48/verification/model.log) · [最终浏览器路径](/Users/lipeng1/Desktop/中医练习生/axis-lock-candidate-20261119/release/local-20261119-test48/verification/final-browser.log) · [真实结案计分](/Users/lipeng1/Desktop/中医练习生/axis-lock-candidate-20261119/release/local-20261119-test48/verification/final-settlement-browser.log) · [文件清单](/Users/lipeng1/Desktop/中医练习生/axis-lock-candidate-20261119/release/local-20261119-test48/files.json) · [同源切换回读](/Users/lipeng1/Desktop/中医练习生/axis-lock-candidate-20261119/release/local-20261119-test48/verification/local-port-release.log)

本轮为桌面浏览器触控模拟，手机实机手感仍需实际试玩。
