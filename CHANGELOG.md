# Changelog

本项目遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/) 风格，版本号采用语义化版本。

## [1.0.0] - 2026-12-17

### Added

- `SKILL.md`：六条铁律、八步工作流、A/B/C/D 置信度分级、输出前九项自检、禁止项、批量分层筛查
- `docs/workflow.md`：逐步细节与失败出口
- `docs/verification-rules.md`：四关判定条件与冲突取舍优先级
- `docs/sources.md`：分学科权威源清单、覆盖盲区、方法依据
- `docs/hallucination-cases.md`：六类红队反例与验收标准
- `templates/verification-report.md`：报告模板
- `examples/`：输入样例与占位报告样例
- 中英双语 README、MIT 许可证、贡献指南、Issue / PR 模板、CITATION.cff

### 设计原则

- 检索与生成分离，题录字段只来自检索返回的原始记录
- 四关递进：存在性 → 元数据 → 语义 → 出版状态
- 「真实 ≠ 支持」，回原文核对论断
- 未核实项显式标注，C/D 级条目不得进入参考文献列表
