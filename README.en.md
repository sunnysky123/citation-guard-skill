# Citation Guard · A Skill for Literature Retrieval & Citation Verification

> Feed it any piece of content; get back a verification report with a complete evidence chain.
> The goal is not exhaustive retrieval — it is making every single citation **non-fabricated, traceable, and reproducible**.

[中文](README.md) · [Rules](docs/verification-rules.md) · [Sources](docs/sources.md) · [Red-team cases](docs/hallucination-cases.md)

## Why

Generative AI accelerated literature search, and simultaneously pushed "hallucinated citations" into the knowledge production pipeline. A review of ~2.5 million PubMed papers found that in the first 7 weeks of 2026 roughly **1 in every 277 papers** cited a nonexistent work; fabricated biomedical citations grew about 12-fold in two years [1]. A systematic audit of 2.5 million papers and 111 million references estimated nearly **150,000 AI-fabricated references** across arXiv, bioRxiv, SSRN and PMC in 2025, with an estimated **78.8%** of fake citations passing existing review [2]. In one experiment, three LLMs classified **over 80%** of retracted papers as "not retracted" and invented journal names, DOIs and retraction notices [3].

Errors come in four layers, each harder to catch than the last:

| Layer | Failure | Detection |
|---|---|---|
| L1 Fabricated | The paper does not exist | Easy |
| L2 Metadata drift | Real paper, wrong year / volume / pages / DOI / author order | Medium |
| L3 Misattribution | DOI resolves, but to a different article | Medium |
| L4 Unsupported attribution | Real paper, correct metadata, but the source does not support the claim | Hardest, most damaging |

**Core position: never let an AI verify citations it generated itself.** Retrieval and generation must be separated, and verification must be a mandatory, layered, multi-source process independent of generation.

## What it does

- Decomposes input into searchable concepts and query strings
- Retrieves across independent authoritative indexes, then returns to the original text
- Judges each item on existence / metadata / semantics / publication status
- Emits a report with evidence coordinates and confidence grades
- States exactly which items cannot be cited, at which gate, and why

It does **not** produce bibliographies from model memory, soften "unverified" into "probably correct", invent identifiers for records without DOIs, make the final citation decision for the researcher, or promise 100% recall or precision.

## Quick start

The repo follows the common `SKILL.md` convention for agent skills — no dependencies.

1. Put `SKILL.md` in your agent's skill directory, or use it as a system instruction.
2. Keep `docs/` and `templates/` alongside it.
3. Submit content plus a verification level (quick / standard / strict; default standard).

```
Verify at standard level: "Protein X suppresses phosphorylation of Z via the Y pathway."
```

## Pipeline

```
Step 0 Parse input        → atomic items, source list, retrieval date
Step 1 Concepts & queries → concepts, synonyms, query strings ONLY; no bibliographic fields
Step 2 Multi-source search→ Crossref / OpenAlex / PubMed / CNKI-Wanfang-VIP / publisher / retractions
Step 3 L1 Existence       → exact-title lookup; fail fast and label "likely fabricated"
Step 4 L2 Metadata        → field-by-field match; open DOI landing page, confirm same work
Step 5 L3 Semantics       → locate supporting passage, sample size, significance, qualifiers
Step 6 L4 Status          → retractions, corrections, preprint vs. version of record
Step 7 Cross-check matrix → cross-source agreement, conflict resolution, A/B/C/D grade
Step 8 Report             → evidence chain, coordinates, human-review list, do-not-cite list
```

## Six hard rules

1. **Separate retrieval from generation.** Every bibliographic field must come from a returned original record.
2. **No evidence, no conclusion.** Attach coordinates (record / DOI landing page / passage, figure, page, date) to every claim.
3. **Four sequential gates.** Stop and label at the first failure.
4. **Two or more independent sources.** Compare title, authors, year and DOI together.
5. **Real ≠ supportive.** A real paper with perfect metadata still has to actually say what you claim.
6. **Surface what you cannot verify.** An explicit "questionable / unverified" list; no self-attestation by the AI.

## Confidence grades

- **A Verified**: ≥2 independent indexes agree + metadata matches + semantics confirmed + status normal
- **B Basically confirmed**: records agree and metadata matches, semantics checked at abstract level only
- **C Questionable**: conflicting sources / metadata drift / single source / no full text
- **D Unusable**: likely fabricated, semantically unsupported, retracted

**C/D items must never be formatted as ready-to-cite references.**

## Limitations

No tool can catch 100% of AI-fabricated citations with one click [4]; this is a layered workflow, not a guarantee. Index coverage differs — Crossref does not cover every publication, and books, theses, conference papers, some Chinese journals and pre-2000 literature may legitimately lack a DOI. **"Not found" is not evidence of nonexistence.** Retraction and predatory-journal detection suffer from database lag and require human review. Correct references do not imply methodological quality. **AI finds leads; the researcher confirms the citation.**

## References

[1] 科学网 / Sciencenet, on the 97.1-million-reference audit
[2] 中国社会科学网 / CSSN, on the 2.5M-paper / 111M-reference audit
[3] 万方科研诚信平台, on LLM misjudgment of retracted papers
[4] 阳明交大图书馆 & 人民网, on the absence of a perfect tool and existing checkers

See [docs/sources.md](docs/sources.md) for the full list.

## License

[MIT](LICENSE) © 2026 sunnysky
