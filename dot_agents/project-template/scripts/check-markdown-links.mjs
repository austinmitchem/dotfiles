/**
 * Checks that every in-page anchor and relative file link in a markdown file resolves.
 *
 * Run: node .agents/scripts/check-markdown-links.mjs <file.md> [more.md ...]
 *
 * Anchors are matched against heading slugs built the way GitLab and GitHub build them:
 * lowercased, backticks and punctuation other than `-` and `_` dropped, spaces turned into
 * hyphens. A link like `[2.4](#24-retry-the-request-once)` passes only
 * if some heading produces that slug. Relative links are resolved against the file's own folder,
 * and any `#fragment` on them is ignored. URLs are skipped.
 *
 * Exits with status 1 when anything fails to resolve, so it can gate a commit.
 */
import fs from 'node:fs';
import path from 'node:path';

const headingSlug = (headingText) =>
  headingText
    .toLowerCase()
    .replace(/`/g, '')
    .replace(/[^\w\- ]/g, '')
    .replace(/ /g, '-');

const checkFile = (filePath) => {
  const text = fs.readFileSync(filePath, 'utf8');
  const headingSlugs = new Set(
    [...text.matchAll(/^#{1,6} (.+)$/gm)].map((match) => headingSlug(match[1]))
  );

  const unresolvedAnchors = [
    ...new Set(
      [...text.matchAll(/\]\(#([^)]+)\)/g)]
        .map((match) => match[1])
        .filter((anchor) => !headingSlugs.has(anchor))
    ),
  ];

  const missingFiles = [
    ...new Set(
      [...text.matchAll(/\]\(([^#)][^)]*)\)/g)]
        .map((match) => match[1].split('#')[0])
        .filter((target) => !/^[a-z]+:/i.test(target))
        .filter((target) => !fs.existsSync(path.join(path.dirname(filePath), target)))
    ),
  ];

  for (const anchor of unresolvedAnchors) console.log(`${filePath}: unresolved anchor #${anchor}`);
  for (const target of missingFiles) console.log(`${filePath}: missing file ${target}`);
  return unresolvedAnchors.length + missingFiles.length;
};

const filePaths = process.argv.slice(2);
if (filePaths.length === 0) {
  console.error('Usage: node .agents/scripts/check-markdown-links.mjs <file.md> [more.md ...]');
  process.exit(2);
}

const failureCount = filePaths.reduce((total, filePath) => total + checkFile(filePath), 0);
if (failureCount === 0)
  console.log(`All anchors and file links resolve in ${filePaths.length} file(s).`);
process.exit(failureCount === 0 ? 0 : 1);
