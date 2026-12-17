# Changelog

本项目遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/) 风格，版本号采用语义化版本。

## [1.1.0] - 2026-12-17

### Added

- `scripts/verify-references.mjs`：批量 L1/L2 预筛脚本（零依赖 Node.js ≥ 18；DOI 内容协商 + Crossref 检索；输出与报告模板对齐的 CSV；只做机械预筛，不替代人工核验）
- `scripts/check-links.mjs`：Markdown 相对链接与锚点检查器（CI 用）
- `.github/workflows/ci.yml`：CITATION.cff 校验（cffconvert）+ Markdown 链接检查 + 脚本冒烟测试
- `docs/search-templates.md`：医学 / 社科 / 工程 / 中文社科的分学科检索式模板与失败重试链
- `docs/hallucination-cases.md`：红队反例从 6 类扩到 10 类（新增：预印本冒充正式发表、掠夺性期刊、拼凑引用 Frankencitation、AI 自查自证）
- `docs/verification-rules.md`：新增「期刊可信度与版本状态」判定（掠夺性期刊降 C、预印本冒充正式版按 L2 版本错位、Frankencitation 处置）；A 级条件加入「期刊可信度无存疑信号」
- `docs/sources.md`：新增脚本友好核验方法（DOI 内容协商、Crossref REST API、Crossref 撤稿数据）、免费中文补充源（国家哲学社会科学文献中心）
- `templates/verification-report.md`：新增机器可读输出（CSV 列定义）与 Zotero 对接流程
- `examples/input-sample.md`：新增类型 B（摘要片段）输入样例；批量样例补充脚本预筛提示
- `examples/sample-report.md`：新增批量核验（类型 D）占位演示
- `README.md` / `README.en.md`：Agent 安装路径表、脚本用法、10 类红队验收、路线图勾选；英文版补齐「输出长什么样」「红队验收」「路线图」三节

### Changed

- `SKILL.md`：版本升至 1.1.0；批量场景注明脚本预筛的边界（只做 L1/L2）；配套文件清单更新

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
