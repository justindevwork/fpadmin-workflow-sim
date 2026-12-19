import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const TEXT_EXTS = new Set(['.html', '.js', '.css', '.json']);
const IGNORED_FILES = new Set(['.DS_Store', 'Thumbs.db']);
const EXTERNAL_URL_RE =
  /(?:https?:\/\/[^\s"'`<>)]+|fonts\.googleapis|fonts\.gstatic|unpkg\.com|jsdelivr|cdnjs\.cloudflare)/gi;
const ALLOWED_NON_NETWORK_URL_RE =
  /^https?:\/\/(?:www\.w3\.org\/|react\.dev\/errors|reactjs\.org\/|tailwindcss\.com(?:\/|$)|vite\.dev\/|vitejs\.dev\/)/i;
const LEAKED_CONTEXT_RE = /(?:aistudio|Brand_Color_Guide|HANDOFF_P\d|SKILL_[0-9a-f]+)/i;

export function collectBuildFiles(dir, baseDir = dir, ignored = IGNORED_FILES) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    if (ignored.has(entry.name)) continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectBuildFiles(fullPath, baseDir, ignored));
    } else if (entry.isFile()) {
      const relPosix = path.relative(baseDir, fullPath).split(path.sep).join('/');
      files.push(relPosix);
    }
  }

  return files.sort();
}

export function scanDirForExternalCdns(targetDir) {
  if (!fs.existsSync(targetDir)) {
    throw new Error(`Build directory not found: ${targetDir}`);
  }

  const relFiles = collectBuildFiles(targetDir);
  if (!relFiles.includes('index.html')) {
    throw new Error(`Missing index.html in ${targetDir}`);
  }

  const violations = [];

  for (const rel of relFiles) {
    if (LEAKED_CONTEXT_RE.test(rel)) {
      violations.push(`${rel}: leaked context/brand filename detected`);
    }
    const ext = path.extname(rel).toLowerCase();
    if (!TEXT_EXTS.has(ext)) continue;

    const content = fs.readFileSync(path.join(targetDir, rel), 'utf-8');
    const matches = content.match(EXTERNAL_URL_RE);
    if (!matches) continue;

    for (const match of matches) {
      if (ALLOWED_NON_NETWORK_URL_RE.test(match)) continue;
      violations.push(`${rel}: ${match}`);
    }
  }

  if (violations.length > 0) {
    throw new Error(`Zero-CDN audit failed in ${targetDir}:\n${violations.join('\n')}`);
  }

  return { fileCount: relFiles.length, relFiles };
}

function main() {
  const targetArg = process.argv[2] ?? 'dist';
  const targetDir = path.resolve(process.cwd(), targetArg);
  const { fileCount } = scanDirForExternalCdns(targetDir);
  console.log(`STATUS: PASS | External CDN URLs: 0 | Files Scanned: ${fileCount}`);
}

const isEntrypoint =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isEntrypoint) {
  try {
    main();
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  }
}
