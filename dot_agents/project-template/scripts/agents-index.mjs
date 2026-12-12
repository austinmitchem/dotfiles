/**
 * Generates .agents/INDEX.md from the frontmatter of every document under
 * .agents/plans, .agents/artifacts, and .agents/decisions, and validates every
 * relative link in .agents.
 *
 * Run: node .agents/scripts/agents-index.mjs
 *
 * The .mjs extension makes Node treat this file as ESM whatever the host
 * project's package.json says, so it runs with no install and no build step.
 *
 * Reads only the frontmatter, never the body, so the cost stays flat as the
 * corpus grows. Writes nothing except .agents/INDEX.md. Exits non-zero when a
 * frontmatter block is malformed or a link does not resolve, so it is safe to
 * wire into a hook later.
 */

import { readdirSync, readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const AGENTS_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const REPO_ROOT = resolve(AGENTS_DIR, '..');
const INDEX_PATH = join(AGENTS_DIR, 'INDEX.md');

/** Directories scanned for indexable documents, in the order their type is reported. */
const DOCUMENT_SECTIONS = [
  { directory: 'plans', type: 'plan' },
  { directory: 'artifacts', type: 'artifact' },
  { directory: 'decisions', type: 'decision' },
];

const REQUIRED_KEYS = ['title', 'date', 'status', 'topic', 'summary'];

/** Statuses sorted above everything else, because they are rewritten in place. */
const PINNED_STATUSES = new Set(['living']);

/**
 * Statuses dropped from the main table into the compact "Not current" list.
 *
 * This is what keeps the index lean, so no file has to move. Add 'implemented'
 * here to demote shipped plans as well. Documents stay where they are either
 * way, so changing this set breaks no links.
 */
const HIDDEN_STATUSES = new Set(['abandoned', 'superseded', 'historical']);

/**
 * Directories never walked for link validation.
 *
 * `archive/` holds documents kept as frozen records: they cite files that later
 * get renamed, and an unrelated rename should not fail the run. Add the name of
 * any other directory of generated output that nobody maintains by hand.
 */
const UNVALIDATED_DIRECTORIES = new Set(['archive']);

const problems = [];
const warnings = [];

/**
 * Parses a frontmatter block into a flat object.
 *
 * Deliberately strict and hand-written: the schema is a handful of keys we
 * control, and a parser that refuses what it does not understand is better than
 * one that guesses and puts wrong text in the index. Values are single-line.
 * Splitting on the first ": " keeps colons inside values intact, as in
 * "title: Login Flow: Findings and Oddities".
 *
 * @returns {Record<string, unknown> | null | undefined} null when the file has no
 *   frontmatter at all, undefined when the block is present but unusable and a problem
 *   has already been recorded.
 */
function parseFrontmatter(text, displayPath) {
  const lines = text.split('\n');
  if (lines[0]?.trim() !== '---') return null;

  const closingIndex = lines.indexOf('---', 1);
  if (closingIndex === -1) {
    problems.push(`${displayPath}:1 frontmatter block is never closed`);
    return undefined;
  }

  const data = {};
  for (let i = 1; i < closingIndex; i++) {
    const line = lines[i];
    if (line.trim() === '') continue;

    const match = line.match(/^([a-z_]+):(?:[ \t]+(.*))?$/);
    if (!match) {
      problems.push(`${displayPath}:${i + 1} cannot parse frontmatter line: ${line}`);
      continue;
    }

    const [, key, rawValue] = match;
    let value = rawValue?.trim() ?? '';

    // Formatters wrap long flow sequences across lines, either after the key or with the
    // opening bracket on its own line. Join continuation lines until the sequence closes.
    const opensMultilineSequence =
      (value.startsWith('[') && !value.endsWith(']')) ||
      (value === '' && lines[i + 1]?.trim().startsWith('['));
    if (opensMultilineSequence) {
      while (i + 1 < closingIndex && !value.endsWith(']')) {
        value += (value ? ' ' : '') + lines[++i].trim();
      }
    }

    data[key] = parseValue(value);
  }

  return data;
}

function parseValue(raw) {
  if (raw === '' || raw === 'null' || raw === '~') return null;
  if (raw.startsWith('[') && raw.endsWith(']')) {
    const inner = raw.slice(1, -1).trim();
    if (inner === '') return [];
    return inner
      .split(',')
      .map((entry) => entry.trim().replace(/^["']|["']$/g, ''))
      .filter((entry) => entry !== '');
  }
  return raw.replace(/^["']|["']$/g, '');
}

/**
 * Lists the top-level markdown files of a directory.
 *
 * Subdirectories are ignored rather than skipped by name, which is what keeps
 * archive/ out of the index. scripts/ and templates/ never appear
 * because only the three directories in DOCUMENT_SECTIONS are scanned at all.
 */
function listMarkdownFiles(directory) {
  const absolute = join(AGENTS_DIR, directory);
  if (!existsSync(absolute)) return [];

  return readdirSync(absolute)
    .filter((name) => name.endsWith('.md'))
    .filter((name) => statSync(join(absolute, name)).isFile())
    .sort()
    .map((name) => ({ absolute: join(absolute, name), relativeToAgents: `${directory}/${name}` }));
}

function collectDocuments() {
  const documents = [];

  for (const { directory, type } of DOCUMENT_SECTIONS) {
    for (const file of listMarkdownFiles(directory)) {
      const data = parseFrontmatter(readFileSync(file.absolute, 'utf8'), file.relativeToAgents);

      if (data === undefined) continue; // Unusable block; a problem is already recorded.
      if (data === null) {
        warnings.push(`${file.relativeToAgents} has no frontmatter and is not indexed`);
        continue;
      }

      const missing = REQUIRED_KEYS.filter((key) => !data[key]);
      if (missing.length > 0) {
        problems.push(
          `${file.relativeToAgents} is missing frontmatter keys: ${missing.join(', ')}`
        );
        continue;
      }

      documents.push({ ...data, type, path: file.relativeToAgents });
    }
  }

  return documents.sort(compareDocuments);
}

/** Pinned statuses first, then newest first, then by title so ties stay stable. */
function compareDocuments(a, b) {
  const aPinned = PINNED_STATUSES.has(a.status);
  const bPinned = PINNED_STATUSES.has(b.status);
  if (aPinned !== bPinned) return aPinned ? -1 : 1;
  if (a.date !== b.date) return a.date < b.date ? 1 : -1;
  return a.title.localeCompare(b.title);
}

function escapeCell(value) {
  return String(value).replace(/\|/g, '\\|').replace(/\n/g, ' ');
}

/**
 * Renders an unpadded markdown table.
 *
 * Summary cells push this table past any common print width, and Prettier
 * collapses a table it cannot fit rather than aligning it. Emitting the
 * collapsed form directly means a format-on-save never fights the generator.
 */
function renderTable(headers, rows) {
  const line = (cells) => `| ${cells.join(' | ')} |`;

  return [line(headers), line(headers.map(() => '---')), ...rows.map(line)].join('\n');
}

function renderIndex(documents) {
  const current = documents.filter((document) => !HIDDEN_STATUSES.has(document.status));
  const hidden = documents.filter((document) => HIDDEN_STATUSES.has(document.status));

  const rows = current.map((document) => [
    escapeCell(document.date),
    escapeCell(document.type),
    escapeCell(document.topic),
    escapeCell(document.status),
    `[${escapeCell(document.title)}](${document.path})`,
    escapeCell(document.summary),
  ]);

  const sections = [
    '# Index',
    '',
    'Generated from document frontmatter by `scripts/agents-index.mjs`. Do not edit by hand. Run `node .agents/scripts/agents-index.mjs` after adding a document or changing its status.',
    '',
    "Read a row's summary to decide whether to open the document.",
    '',
    '## Working history',
    '',
  ];

  if (rows.length === 0) {
    sections.push('No documents carry frontmatter yet.');
  } else {
    sections.push(renderTable(['Date', 'Type', 'Topic', 'Status', 'Document', 'Summary'], rows));
  }

  if (hidden.length > 0) {
    sections.push(
      '',
      '## Not current',
      '',
      'Outdated documents. Listed without summaries because they are rarely the right document to open. They are still in place, so open one directly when a task is about history.',
      '',
      ...hidden.map(
        (document) =>
          `- ${document.date} ${document.status} [${escapeCell(document.title)}](${document.path})`
      )
    );
  }

  if (warnings.length > 0) {
    sections.push(
      '',
      `${warnings.length} document${warnings.length === 1 ? ' is' : 's are'} not listed above, ` +
        'because they have no frontmatter yet. Run the generator to see which.'
    );
  }

  return `${sections.join('\n')}\n`;
}

/**
 * Resolves a link the way the conventions in README.md describe.
 *
 * A target is first resolved relative to the linking file. A bare target that
 * does not exist there is tried again from the workspace root, which is how
 * links to source code are written. A leading "./" or "../" disables the
 * fallback, so an ambiguous name such as `scripts/` can be pinned to .agents.
 */
function resolveLink(target, containingFile) {
  const relativeToFile = join(dirname(containingFile), target);
  const isExplicitlyRelative = target.startsWith('./') || target.startsWith('../');
  if (isExplicitlyRelative || existsSync(relativeToFile)) return relativeToFile;
  return join(REPO_ROOT, target);
}

/**
 * Checks that every relative markdown link in .agents points at something.
 *
 * Skips the directories in UNVALIDATED_DIRECTORIES. Note that a symlinked file,
 * such as AGENTS.md, is neither a file nor a directory to readdirSync and is
 * therefore never walked.
 */
function validateLinks() {
  for (const file of walkMarkdown(AGENTS_DIR)) {
    const text = readFileSync(file, 'utf8');
    const displayPath = relative(AGENTS_DIR, file);

    for (const match of text.matchAll(/\[[^\]]*\]\(([^)\s]+)\)/g)) {
      const target = match[1].split('#')[0];
      if (target === '' || /^[a-z]+:/i.test(target)) continue;

      if (!existsSync(resolveLink(target, file))) {
        const line = text.slice(0, match.index).split('\n').length;
        problems.push(`${displayPath}:${line} link does not resolve: ${target}`);
      }
    }
  }
}

function* walkMarkdown(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    if (entry.isDirectory() && UNVALIDATED_DIRECTORIES.has(entry.name)) continue;
    const path = join(directory, entry.name);

    if (entry.isDirectory()) {
      yield* walkMarkdown(path);
    } else if (entry.isFile() && entry.name.endsWith('.md')) {
      yield path;
    }
  }
}

const documents = collectDocuments();
writeFileSync(INDEX_PATH, renderIndex(documents));
validateLinks();

const hiddenCount = documents.filter((document) => HIDDEN_STATUSES.has(document.status)).length;
console.log(
  `Indexed ${documents.length} document${documents.length === 1 ? '' : 's'}` +
    (hiddenCount > 0 ? ` (${hiddenCount} listed under "Not current").` : '.')
);

for (const warning of warnings) console.warn(`  warning: ${warning}`);
for (const problem of problems) console.error(`  error: ${problem}`);

if (problems.length > 0) {
  console.error(`\n${problems.length} problem${problems.length === 1 ? '' : 's'} found.`);
  process.exit(1);
}
