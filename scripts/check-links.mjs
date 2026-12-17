#!/usr/bin/env node
/**
 * Citation Guard · Markdown 相对链接检查器
 *
 * 零第三方依赖（Node >= 18）。检查仓库内所有 Markdown 文件的相对链接与锚点：
 * - 相对路径目标是否存在（含 #anchor 部分）
 * - 仓库内文件的锚点是否存在于目标文件标题中
 * - 外部 http(s) 链接不检查（CI 环境不稳定，且外链内容不受本仓库控制）
 *
 * 用法：node scripts/check-links.mjs [仓库根目录]
 */

import { readFile, readdir } from "node:fs/promises";
import { join, relative, resolve, extname } from "node:path";
import process from "node:process";

const MD_LINK_RE = /\[[^\]]*\]\(([^)]+)\)/g;
const HEADING_RE = /^#{1,6}\s+(.*)$/;
const ANCHOR_CHARS = /[^\p{L}\p{N}\- ]/gu;

/** GitHub 风格锚点：小写、去标点、空格转连字符。 */
function slugify(heading) {
  return heading.trim().toLowerCase().replace(ANCHOR_CHARS, "").replaceAll(" ", "-");
}

async function walk(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.name === ".git" || entry.name === "node_modules") continue;
    const p = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(p)));
    else if (entry.isFile() && entry.name.endsWith(".md")) out.push(p);
  }
  return out;
}

const anchorCache = new Map();

async function collectAnchors(path) {
  if (anchorCache.has(path)) return anchorCache.get(path);
  const anchors = new Set();
  let inCode = false;
  for (const line of (await readFile(path, "utf-8")).split(/\r?\n/)) {
    if (line.trim().startsWith("```")) { inCode = !inCode; continue; }
    if (inCode) continue;
    const m = line.match(HEADING_RE);
    if (m) anchors.add(slugify(m[1]));
  }
  anchorCache.set(path, anchors);
  return anchors;
}

async function main() {
  const root = resolve(process.argv[2] ?? ".");
  const mdFiles = (await walk(root)).sort();
  const errors = [];

  for (const md of mdFiles) {
    const lines = (await readFile(md, "utf-8")).split(/\r?\n/);
    let inCode = false;
    for (let lineno = 1; lineno <= lines.length; lineno++) {
      const line = lines[lineno - 1];
      if (line.trim().startsWith("```")) { inCode = !inCode; continue; }
      if (inCode) continue;
      for (const target of line.matchAll(MD_LINK_RE)) {
        const raw = target[1];
        if (/^(https?:|mailto:|<)/.test(raw)) continue;
        const [targetPath, anchor = ""] = raw.split("#");
        const rel = relative(root, md);
        if (targetPath === "") {
          if (anchor && !(await collectAnchors(md)).has(anchor)) {
            errors.push(`${rel}:${lineno} 锚点 #${anchor} 不存在`);
          }
          continue;
        }
        const dest = resolve(md, "..", targetPath);
        if (!(await exists(dest))) {
          errors.push(`${rel}:${lineno} 链接目标不存在: ${targetPath}`);
          continue;
        }
        if (anchor && extname(dest) === ".md" && !(await collectAnchors(dest)).has(anchor)) {
          errors.push(`${rel}:${lineno} 锚点 #${anchor} 在 ${relative(root, dest)} 中不存在`);
        }
      }
    }
  }

  if (errors.length) {
    console.log(`发现 ${errors.length} 个链接问题：`);
    for (const e of errors) console.log(`  ${e}`);
    process.exit(1);
  }
  console.log(`链接检查通过：${mdFiles.length} 个 Markdown 文件。`);
}

async function exists(p) {
  try {
    await readdir(p);
    return true;
  } catch {
    try {
      await readFile(p);
      return true;
    } catch {
      return false;
    }
  }
}

main();
