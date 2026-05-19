#!/usr/bin/env bun
/**
 * build-index.ts
 * Generates skills-index.json by reading frontmatter from all SKILL.md files
 * under hermes/, native/ and br-pack/ directories.
 *
 * Usage:
 *   bun run scripts/build-index.ts
 *
 * Output:
 *   skills-index.json in the repo root
 */

import { glob } from 'glob';
import { readFileSync, writeFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import matter from 'gray-matter';
import path from 'node:path';

const REPO_ROOT = new URL('..', import.meta.url).pathname;
const REPO_RAW = 'https://raw.githubusercontent.com/Ecoupdigital/forgeclaw-skills/main';

type SkillSource = 'hermes' | 'native' | 'br-pack';

interface SkillIndexEntry {
  id: string;
  name: string;
  description: string;
  tags: string[];
  source: SkillSource;
  version: string;
  license: string;
  author?: string;
  mcpDeps: string[];
  bodyUrl: string;
  assetsUrl?: string;
  hash: string;
  size: number;
}

interface SkillIndex {
  version: number;
  generated_at: string;
  skills: SkillIndexEntry[];
}

const KNOWN_SOURCES: readonly SkillSource[] = ['hermes', 'native', 'br-pack'] as const;

function isKnownSource(value: string): value is SkillSource {
  return (KNOWN_SOURCES as readonly string[]).includes(value);
}

async function buildIndex() {
  // Resolve globs relative to repo root
  const pattern = '{hermes,native,br-pack}/*/SKILL.md';
  const files = await glob(pattern, { cwd: REPO_ROOT, absolute: false });

  if (files.length === 0) {
    console.warn('Warning: no SKILL.md files found matching', pattern);
  }

  const skills: SkillIndexEntry[] = files.map((relFile) => {
    const absFile = path.join(REPO_ROOT, relFile);
    const content = readFileSync(absFile, 'utf8');
    const { data } = matter(content);

    const dir = path.dirname(relFile); // e.g. hermes/github-pr-workflow or br-pack/asaas
    const parts = dir.split('/');
    const dirSource = parts[0];
    if (!isKnownSource(dirSource)) {
      throw new Error(`Unknown source directory: ${dirSource} (expected one of: ${KNOWN_SOURCES.join(', ')})`);
    }
    // Custom `source:` field in SKILL.md frontmatter wins (lets a skill self-declare br-pack
    // even if accidentally placed elsewhere); fallback to directory. Validated against known set.
    const declaredSource = typeof data.source === 'string' && isKnownSource(data.source)
      ? (data.source as SkillSource)
      : null;
    const sourceDir: SkillSource = declaredSource ?? dirSource;
    const id = parts[1]; // skill ID = directory name

    const hash = createHash('sha256').update(content).digest('hex');
    const size = Buffer.byteLength(content, 'utf8');
    // bodyUrl always reflects the on-disk path (dirSource), never the declared override —
    // that's where the file actually lives in git.
    const bodyUrl = `${REPO_RAW}/${dirSource}/${id}/SKILL.md`;

    // Resolve tags from either flat 'tags' or nested 'metadata.hermes.tags'
    const tags: string[] =
      data.tags ??
      data.metadata?.hermes?.tags ??
      data.metadata?.tags ??
      [];

    // Resolve MCP deps from 'mcpDeps' or nested 'metadata.forgeclaw.required_mcps'
    const mcpDeps: string[] =
      data.mcpDeps ??
      data.metadata?.forgeclaw?.required_mcps ??
      [];

    const entry: SkillIndexEntry = {
      id,
      name: data.name ?? id,
      description: data.description ?? '',
      tags,
      source: sourceDir,
      version: data.version ?? '1.0.0',
      license: data.license ?? 'MIT',
      mcpDeps,
      bodyUrl,
      hash,
      size,
    };

    if (data.author) entry.author = data.author;

    return entry;
  });

  // Sort alphabetically by source then id for deterministic output
  skills.sort((a, b) => {
    const srcCmp = a.source.localeCompare(b.source);
    return srcCmp !== 0 ? srcCmp : a.id.localeCompare(b.id);
  });

  const index: SkillIndex = {
    version: 1,
    generated_at: new Date().toISOString(),
    skills,
  };

  const outPath = path.join(REPO_ROOT, 'skills-index.json');
  writeFileSync(outPath, JSON.stringify(index, null, 2) + '\n');
  console.log(`Generated skills-index.json with ${skills.length} skill(s).`);
}

buildIndex().catch((err) => {
  console.error('build-index failed:', err);
  process.exit(1);
});
