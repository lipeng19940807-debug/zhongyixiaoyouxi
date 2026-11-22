---
title: 项目：下载与审查倪海厦Skill
tags:
  - 项目
  - AI工具
  - Skill
  - 中医学习
type: project
source: human+ai
status: in-progress
date: 2026-07-12
related:
  - "[[项目：研究 CLI、MCP、Skill 下载渠道]]"
archived: true
archived_at: 2026-09-14 22:45 CST
archive_reason: 项目已从短期项目归档
---

# 项目：下载与审查倪海厦Skill

## 项目目标

- 下载并审查抖音视频提到的开源 `nihaisha` Skill。
- 明确它的适用边界、来源和更新方式；仅作为课程学习与资料检索工具使用。

## 已完成

- [x] 定位原始仓库：<https://github.com/JuneYaooo/nihaisha-nishi-tcm>
- [x] 核对远程仓库提交可访问。
- [x] 下载浅克隆到 `nihaisha-nishi-tcm/`。
- [x] 记录当前版本：`e79cf0e94482b64f07ff9e4a0872dddd099b609e`（2026-06-27）。
- [x] 阅读 `SKILL.md` 的用途与安全规则。

## 当前结论

该项目是倪海厦课程资料的 Agent Skill，支持课程检索、方证/穴位理论辨析、学习笔记整理，以及板书和 PDF 证据索引。仓库自身将用途限定为学习与资料整理：不得作为个人诊断、处方、剂量或自行用药依据。

> [!warning] 健康使用边界
> 涉及真实症状、用药、针灸操作、孕产妇、儿童、急症或严重疾病时，不能用该 Skill 作决策；应咨询合格医生或及时就医。

## 本地下载

- 源码目录：`nihaisha-nishi-tcm/`
- 下载方式：Git 浅克隆（`--depth 1`）
- 当前占用：约 175 MB；包含课程资料、截图证据和检索脚本。

## 后续任务

- [ ] 审查 `install_as_skill.sh`：确认目标安装路径与是否会覆盖现有 Skill。
- [ ] 按需要选择安装到 Codex Skill 目录；安装前再次核对更新提交与差异。
- [ ] 用 3 个纯学习型问题验证检索、证据引用和安全边界。

## 来源

- 视频：<https://www.douyin.com/video/7661165497682249087>
- 开源仓库：<https://github.com/JuneYaooo/nihaisha-nishi-tcm>
