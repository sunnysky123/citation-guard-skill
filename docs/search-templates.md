# 分学科检索式模板

`SKILL.md` Step 1 的可执行模板库。按学科选用；每个模板都给出**首选检索式**与**失败重试链**。所有检索式只含概念与字段限定，不含任何题录字段——题录必须来自检索返回的原始记录。

> 通用重试链（任何学科先走这条）：
> ① 完整标题加引号精确匹配 → ② 去掉年份，标题关键词 + 第一作者姓氏 → ③ 换库重试 → ④ 仍无结果记「该库无结果 / 覆盖盲区」，**不判不存在**。

## 医学 / 生命科学

**首选库**：PubMed → Crossref → 出版商官网；全文补充 PMC。

```text
PubMed:   "exact article title"[Title] AND FirstAuthorLastName[Author]
          失败重试: title keywords[Title] AND last name[Author]（去年份）
MeSH 扩展: 概念词 → 对应 MeSH 词（如 "heart attack" → Myocardial Infarction）
          "concept MeSH term"[MeSH Terms] AND "second concept"[MeSH Terms]
Crossref: query.bibliographic = 完整标题; query.author = 第一作者姓氏
PMC:      site 限定全文，用于 L3 语义核验取段落
```

**学科特有陷阱**：
- 在线首发年（`Epub`）与正式卷期年不一致是 L2 高发区，比对时两个年份都要记
- 临床试验先查 ClinicalTrials.gov 编号是否真实存在
- 预印本（medRxiv / bioRxiv）与正式发表版并存：确认引用的是哪一版

## 社会科学

**首选库**：Crossref → Google Scholar → 出版商官网；引文线索 Web of Science / Scopus（有权限时）。

```text
Crossref: query.bibliographic = 完整标题
Scholar:  "exact article title"（引号精确）
重试:     标题核心名词短语（去副标题）+ 第一作者姓氏
学科扩展: 概念的学科术语变体（如 "job satisfaction" / "work engagement" 分开查）
```

**学科特有陷阱**：
- 书籍章节常无 DOI：改用书名 + 章节名 + 作者在出版社官网 / Google Books 交叉
- 报告类文献（智库、政府）在注册库可能缺失：以机构官网原始发布页为证据坐标

## 工程 / 计算机

**首选库**：Crossref → DBLP（计算机）→ 出版商官网（IEEE / ACM Digital Library）。

```text
Crossref: query.bibliographic = 完整标题
DBLP:     检索标题关键词 + 作者（计算机会议论文的主要注册源）
IEEE/ACM: 站内标题精确检索，确认正式出版记录
arXiv:    预印本版本核对（与正式版比对结论措辞差异）
```

**学科特有陷阱**：
- 会议论文集是 L1 重灾区（AI 常编造不存在的会议/卷次）：必须确认会议真实存在且该卷收录该文
- arXiv 预印本被写成正式发表：查 DOI 是否注册、出版商是否有正式版

## 中文社科 / 人文

**首选库**：知网 → 万方 → 维普（三库交叉）；免费补充：国家哲学社会科学文献中心（www.ncpssd.cn）。

```text
知网:     篇名 = "完整标题"（精确）；失败 → 主题 = 标题关键词 AND 作者 = 第一作者
万方:     标题精确 → 关键词 + 作者组合
维普:     标题精确 → 关键词 + 作者组合
NCPSSD:   免费检索，覆盖部分期刊；无结果不判不存在
```

**学科特有陷阱**：
- 中文刊 DOI 覆盖不全：**不得**因无 DOI 判假，以三库题录记录为证据
- 刊名英译可能不存在（AI 编造英文刊名）：回中文原刊名检索
- 学位论文查知网学位论文库 + 万方学位论文库交叉

## 撤稿 / 出版状态（所有学科通用）

```text
Crossref:  DOI 记录中的 relation 类型（is-retracted-by 等）与 update-to 链
Retraction Watch: 标题 / DOI 检索（数据库已并入 Crossref 生态）
期刊官网:  撤稿 / 更正声明页（出版商官方记录优先级最高）
```

## 使用规则

1. 模板只解决「怎么搜」；判定仍走 [verification-rules.md](verification-rules.md) 的四关。
2. 每次检索都要记录：库、检索式、日期、结果（命中 / 无结果 / 访问受限）。
3. 学科交叉主题（如医学社科交叉）按主要论证所属学科选库，再补第二学科库互证。
