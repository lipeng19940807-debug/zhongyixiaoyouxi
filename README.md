# 中医练习生 · 竖屏 H5 试玩版

一位独立作者做的中医题材竖屏 H5 游戏：玩家经营一间街坊小馆，按「问诊 → 望诊 → 切脉 → 八纲辨证 → 证候治法 → 方药」完成接诊，结案时看到方案判定、自己的依据与仍未确定的地方。

- 技术栈：React 19 + TypeScript + Vite，静态 H5，存档走本机 localStorage（可选 IndexedDB 备份）。
- 当前版本：`0.2.0-test.79`（全美术试玩候选）。
- 试玩范围：第 5–20 游戏日，共 25 位来访者（7 位教材病例 + 18 位故事病例；2 位急症只做求援转诊）。
- **针灸在本轮试玩中暂停**：`ACUPUNCTURE_ENABLED = false`，10 位纯针灸病例不进候诊队列；病例资料、美术与旧存档保留。属有意设计，细节见 `qa/acupuncture-pause-20261123.md`。

## 历史归档

更早的候选版本、旧 TapTap 包、美术原图与项目文档附件（约 32 GB）已归档到本地 NAS：
`/Volumes/Home1/游戏项目归档/中医练习生-归档-20261123`，附 `MANIFEST.txt`（SHA256 + 文件数）。
本仓库只保留当前试玩候选源码与文档 Markdown。

## 本地运行

```bash
npm ci
npm run dev          # 开发预览
npm run build        # 生产构建（dist/client）
```

游戏美术资源较多（`public/assets` 约 117 MB），首次构建/加载会稍慢。

## 测试

```bash
npx tsc --noEmit                       # 类型检查
node --test tests/*.test.mjs           # 全量回归（需先编译游戏模块到 qa/test-build，见 package.json 里的 test:* 脚本）
```

当前状态：556 项中 552 通过；其余 4 项需要项目外的 `art-source/` 原始美术清单才能跑（doctor-comics、Li Ke 图、21 张运行资源、`SAVE_KEY` 文本断言），不是代码问题。

## 目录

| 路径 | 内容 |
| --- | --- |
| `src/game/` | 接诊流程、病例、辨证评分、望诊/切脉、存档模型 |
| `src/Prototype.tsx`、`src/prototype.css` | 页面装配与样式 |
| `tests/` | 回归测试（含问诊文案、结案说明、望诊手势等专项） |
| `qa/` | 各轮验收记录、夹具与专项说明 |
| `public/assets/` | 运行时美术（WebP）与音频 |
| `docs/` | 项目文档（策划、制作进展、视觉设计笔记等 Markdown） |

## 说明与边界

- 病例为教材与虚构教学改编，**不是**真实患者资料；游戏内判定、疗效推演均为玩法模拟，不构成诊疗建议。
- 美术为独立生成资产，原始 PNG 与提示词不在此仓库（保留在本地 `art-source/`）。
- 未绑定 TapTap 主包位、未提审、未上线。
- 更细的约定与决策记录见 `AGENTS.md` 与 `docs/`。

## 许可

保留所有权利（All rights reserved）。未经作者书面许可，不得转载、再发布或商用。
