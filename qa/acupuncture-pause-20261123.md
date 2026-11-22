# 针灸暂停与试玩范围（用户确认）

2026-11-23 · 用户确认：**暂停针灸是我有意为之**，按有意设计记录，不当缺陷回改。

## 范围

- `src/game/content.ts`：`ACUPUNCTURE_ENABLED = false`。
- 下线 10 位纯针灸/以针灸为主线的故事病例：
  `story-lu-qian`、`story-bai-weiyang`、`story-wen-ling`、`story-shen-yanzhi`、`story-liang-tang`、
  `story-shao-pingzhou`、`story-tang-zhenzhou`、`story-wen-jingli`、`story-ding-guanhai`、`story-tian-maizhi`。
- 试玩患者数 35 → 25（7 位教材病例 + 18 位故事病例），`TRIAL_PATIENT_COUNT = 25`。
- 同步收起的入口：选方页针灸入口、成长页针灸分支、书房《甲乙经》、药柜针灸耗材、开馆文案中的“3 份针灸耗材”。

## 保留不动的

- 病例数据、证候治法与检查资料、美术素材都保留在 `CASES` / `public`，只是不进当前候诊与成长入口。
- 旧存档可继续：含已下线病例的访问记录能正常恢复；当日候诊队列里的下线病例会被静默剔除，不会变成点开报错的卡片。
- 停在针灸选穴/时机页的旧草稿：`leaveClinicalNeedle` 与 `Prototype.tsx` 的迁移逻辑会安全退回选方/医馆。
- 启用中的病例都有方剂候选，不会出现“只剩针灸、无方案可提交”的死路。

## 后续要恢复针灸时

1. 把 `ACUPUNCTURE_ENABLED` 改回 `true`，同时确认真机可用的时机引擎与耗材经济。
2. 恢复相关旧测试的病例清单（本次为配合暂停，把 `tests/story-evidence-batch{66,67,68}.test.mjs`、
   `tests/story-evidence-final69.test.mjs`、`tests/legacy-pulse70.test.mjs`、`tests/queue-count.test.mjs`
   中写死的病例改为“只跑启用中病例”）。
3. 同步本文件与 `本机主游戏说明.md` 的人数与入口说明。

## 本次检查中发现并修好的测试

针灸暂停后 15 项旧断言失效（仍按 35 人在册/手动采购写死）。已改为按 `ACTIVE_STORY_CASES` 取在册病例：
`story-evidence-batch66/67/68`、`story-evidence-final69`、`legacy-pulse70`、`queue-count`；
`herb-knowledge` 的采购断言改为不绑定具体变量名（采购行为未变）。

## 仍然红的 4 项（环境问题，与本次无关）

缺 `art-source/doctors-manifest.json` 与来源图：`doctor-comics`、`Li Ke 12 images`、`21张运行资源`、
`SAVE_KEY='qinghe-clinic-v1'` 文本断言。该 4 项在未改动的 test.74 源码副本上同样失败。
