#!/usr/bin/env node
/**
 * Citation Guard · 批量文献预筛查脚本（L1 存在性 / L2 元数据）
 *
 * 零第三方依赖（仅 Node.js 内置模块，Node >= 18）。定位是八步工作流
 * Step 2~4 的机械预筛：
 * - 有 DOI 的条目：DOI 内容协商（doi.org 返回 CSL JSON）+ Crossref 记录
 * - 无 DOI 的条目：Crossref bibliographic 检索（标题 + 第一作者）
 * - 输出 CSV，字段与 templates/verification-report.md 的主表对齐
 *
 * 本脚本只做 L1/L2，不做 L3 语义与 L4 出版状态；所有「未核实」结果
 * 必须按 SKILL.md 的规则人工复核，不得直接当作「文献不存在」的证据。
 *
 * 用法：
 *   node scripts/verify-references.mjs refs.txt
 *   node scripts/verify-references.mjs refs.txt --out report.csv
 *   node scripts/verify-references.mjs refs.txt --level strict --delay 1.5
 *
 * 输入格式：每行一条参考文献（DOI 可写在行内任意位置；# 开头的行忽略）。
 */

import { parseArgs } from "node:util";
import { readFile, writeFile } from "node:fs/promises";
import process from "node:process";

const USER_AGENT =
  "citation-guard-skill/1.1.0 (https://github.com/sunnysky123/citation-guard-skill)";
const DOI_RE = /10\.\d{4,9}\/\S+/i;
const CROSSREF_API = "https://api.crossref.org/works";
const DOI_CONTENT_NEGOTIATION = "https://doi.org/";

// Crossref polite pool：填邮箱可进入更快队列（可选，不填也能用）
const MAILTO = "";

/** @typedef {{raw:string, doi:string, grade:string, label:string, matched_title:string,
 *             matched_authors:string, matched_year:string, matched_container:string,
 *             evidence:string, http_status:string, notes:string}} Result */

function newResult(raw) {
  return {
    raw, doi: "", grade: "C 存疑", label: "", matched_title: "", matched_authors: "",
    matched_year: "", matched_container: "", evidence: "", http_status: "", notes: "",
  };
}

async function httpGetJson(url, accept, timeoutMs = 30000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(url, {
      headers: { "User-Agent": USER_AGENT, Accept: accept },
      signal: controller.signal,
      redirect: "follow",
    });
    const body = await resp.text();
    return { status: resp.status, body };
  } catch (err) {
    return { status: 0, body: err?.name === "AbortError" ? "timeout" : String(err) };
  } finally {
    clearTimeout(timer);
  }
}

async function doiLookup(doi) {
  const url = DOI_CONTENT_NEGOTIATION + encodeURIComponent(doi);
  const { status, body } = await httpGetJson(url, "application/vnd.citationstyles.csl+json");
  if (status === 200) {
    try {
      return { rec: JSON.parse(body), status: "doi.org 200" };
    } catch {
      return { rec: null, status: "doi.org 200 (invalid JSON)" };
    }
  }
  if (status === 404) return { rec: null, status: "doi.org 404 (DOI 未注册)" };
  return { rec: null, status: `doi.org ${status || "network error"}` };
}

async function crossrefByDoi(doi) {
  const { status, body } = await httpGetJson(`${CROSSREF_API}/${encodeURIComponent(doi)}`, "application/json");
  if (status === 200) {
    try {
      return JSON.parse(body).message ?? null;
    } catch {
      return null;
    }
  }
  return null;
}

async function crossrefSearch(title, author) {
  const params = new URLSearchParams({ "query.bibliographic": title, rows: "3" });
  if (author) params.set("query.author", author);
  if (MAILTO) params.set("mailto", MAILTO);
  const { status, body } = await httpGetJson(`${CROSSREF_API}?${params}`, "application/json");
  if (status !== 200) return [];
  try {
    return JSON.parse(body).message?.items ?? [];
  } catch {
    return [];
  }
}

function normalizeTitle(t) {
  return (t || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

/** 简易 token 重叠率（Jaccard）。仅用于预筛排序，不作为最终判定。 */
function titleSimilarity(a, b) {
  const sa = new Set(normalizeTitle(a).split(" ").filter(Boolean));
  const sb = new Set(normalizeTitle(b).split(" ").filter(Boolean));
  if (!sa.size || !sb.size) return 0;
  let inter = 0;
  for (const t of sa) if (sb.has(t)) inter++;
  return inter / (sa.size + sb.size - inter);
}

/** 从一行参考文献里粗提标题：取引号内内容，否则取最长的标点分隔段。 */
function extractTitle(line) {
  const m = line.match(/["“”]([^"“”]{8,})["“”]/);
  if (m) return m[1].trim();
  const parts = line.split(/[.。;；]/).map((p) => p.trim().replace(/^[\s[\](){}\-—]+|[\s[\](){}\-—]+$/g, "")).filter((p) => p.length > 12);
  return parts.length ? parts.reduce((a, b) => (b.length > a.length ? b : a)) : line.trim();
}

/** 粗提第一作者姓氏：取行首第一个词（排除数字与年份）。 */
function extractFirstAuthor(line) {
  const m = line.match(/^\s*([\p{L}]+)/u);
  return m ? m[1] : "";
}

function recordFields(rec) {
  const title = rec.title?.[0] ?? "";
  const authors = (rec.author ?? [])
    .map((a) => [a.family, a.given].filter(Boolean).join(", "))
    .join("; ");
  let year = "";
  for (const key of ["published-print", "published-online", "issued", "created"]) {
    const y = rec[key]?.["date-parts"]?.[0]?.[0];
    if (y) { year = String(y); break; }
  }
  const container = rec["container-title"]?.[0] ?? "";
  const doi = rec.DOI ?? "";
  const url = rec.URL || (doi ? `https://doi.org/${doi}` : "");
  return { title, authors, year, container, url };
}

/** @returns {Promise<Result>} */
async function verifyLine(line, level) {
  const res = newResult(line.trim());
  const doiM = line.match(DOI_RE);
  res.doi = doiM ? doiM[0].replace(/[.,;)\]]+$/, "") : "";

  if (res.doi) {
    const { rec, status } = await doiLookup(res.doi);
    res.http_status = status;
    if (rec) {
      Object.assign(res, matchedOf(recordFields(rec)));
      res.grade = "B 基本确认";
      res.label = "DOI 解析成功";
      res.notes = "L1/L2 预筛通过；L3 语义与 L4 出版状态需人工核验";
    } else {
      // DOI 解析失败：可能是网络/权限问题，也可能是 DOI 错误，不能直接判死
      const cr = await crossrefByDoi(res.doi);
      if (cr) {
        Object.assign(res, matchedOf(recordFields(cr)));
        res.grade = "B 基本确认";
        res.label = "DOI 内容协商失败，Crossref 记录命中";
        res.notes = "doi.org 未返回 CSL JSON；以 Crossref 记录为准，L3/L4 需人工核验";
      } else {
        res.grade = "C 存疑";
        res.label = "❌ 未核实·疑似虚构";
        res.notes = `DOI 未解析（${status}）；按规则不得据此判定文献不存在，需换库人工复核`;
      }
    }
    return res;
  }

  // 无 DOI：Crossref bibliographic 检索
  const title = extractTitle(line);
  const author = extractFirstAuthor(line);
  const items = await crossrefSearch(title, author);
  let best = null, bestSim = 0;
  for (const it of items) {
    const sim = titleSimilarity(title, it.title?.[0] ?? "");
    if (sim > bestSim) { best = it; bestSim = sim; }
  }

  const threshold = level === "strict" ? 0.85 : 0.75;
  if (best && bestSim >= threshold) {
    Object.assign(res, matchedOf(recordFields(best)));
    res.grade = "C 存疑";
    res.label = "标题相似命中（单源）";
    res.notes = `相似度 ${bestSim.toFixed(2)}；单源命中不得直接进可用清单，需第二库互证 + 逐字段人工比对`;
  } else {
    res.grade = "C 存疑";
    res.label = "❌ 未核实·疑似虚构";
    res.notes = "Crossref 无命中或相似度不足；按规则「查不到 ≠ 不存在」，需换库（PubMed/OpenAlex/中文三库）人工复核";
  }
  return res;
}

function matchedOf(f) {
  return {
    matched_title: f.title, matched_authors: f.authors,
    matched_year: f.year, matched_container: f.container, evidence: f.url,
  };
}

const CSV_FIELDS = ["grade", "label", "raw_reference", "doi", "matched_title",
  "matched_authors", "matched_year", "matched_container", "evidence", "http_status", "notes"];

function csvEscape(v) {
  const s = String(v ?? "");
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function toCsv(results) {
  const lines = [CSV_FIELDS.join(",")];
  for (const r of results) {
    lines.push(CSV_FIELDS.map((f) => csvEscape(r[f])).join(","));
  }
  return "\uFEFF" + lines.join("\r\n") + "\r\n"; // BOM 便于 Excel 打开中文
}

async function main() {
  const { values, positionals } = parseArgs({
    options: {
      out: { type: "string", default: "verification-report.csv" },
      level: { type: "string", default: "standard" },
      delay: { type: "string", default: "1.0", short: "d" },
      help: { type: "boolean", short: "h" },
    },
    allowPositionals: true,
  });
  if (values.help || positionals.length !== 1) {
    console.log(`用法: node scripts/verify-references.mjs <输入文件> [--out 输出.csv] [--level quick|standard|strict] [--delay 秒]
输入文件每行一条参考文献；# 开头的行忽略。`);
    process.exit(positionals.length !== 1 ? 2 : 0);
  }
  if (!["quick", "standard", "strict"].includes(values.level)) {
    console.error(`无效等级: ${values.level}`);
    process.exit(2);
  }
  const delay = Number(values.delay);
  if (!Number.isFinite(delay) || delay < 0) {
    console.error(`无效间隔: ${values.delay}`);
    process.exit(2);
  }

  let text;
  try {
    text = await readFile(positionals[0], "utf-8");
  } catch (e) {
    console.error(`无法读取输入文件：${e.message}`);
    process.exit(2);
  }
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));
  if (!lines.length) {
    console.error("输入文件为空");
    process.exit(2);
  }

  console.log(`共 ${lines.length} 条，等级 ${values.level}，间隔 ${delay}s。开始预筛……`);
  const results = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    console.log(`[${i + 1}/${lines.length}] ${line.slice(0, 60)}${line.length > 60 ? "…" : ""}`);
    try {
      results.push(await verifyLine(line, values.level));
    } catch (e) { // 单条失败不中断批量
      const r = newResult(line);
      r.grade = "C 存疑";
      r.label = "脚本异常";
      r.notes = `${e?.name ?? "Error"}: ${e?.message ?? e}；需人工核验`;
      results.push(r);
    }
    if (i < lines.length - 1 && delay > 0) {
      await new Promise((r) => setTimeout(r, delay * 1000));
    }
  }

  await writeFile(values.out, toCsv(results), "utf-8");
  const b = results.filter((r) => r.grade.startsWith("B")).length;
  const c = results.filter((r) => r.grade.startsWith("C")).length;
  console.log(`\n完成：${results.length} 条 → ${values.out}`);
  console.log(`  预筛通过（B）：${b} 条（仍需 L3/L4 人工核验）`);
  console.log(`  待人工复核（C）：${c} 条`);
  console.log("提醒：本脚本只做 L1/L2 预筛；C 级条目不得据此判定为「文献不存在」。");
}

main();
