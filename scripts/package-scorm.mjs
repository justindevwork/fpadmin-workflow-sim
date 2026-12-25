import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { collectBuildFiles, scanDirForExternalCdns } from './check-zero-cdn.mjs';

const ROOT_DIR = process.cwd();
const RELEASE_DIR = path.resolve(ROOT_DIR, 'release');
const VITE_BIN = path.resolve(ROOT_DIR, 'node_modules/vite/bin/vite.js');
const LOCAL_SCORM_THEME_PATH = path.resolve(ROOT_DIR, 'src/styles/theme.scorm.local.css');

const TIER2_SENTINELS = [
  'pf-2turn-01',
  'fp_admin_wb_v2_pf_',
  'ReviewerPeek',
  'Load Sample Progress',
  'CompetencyDashboard',
];

const PORTFOLIO_BRAND_HEX_PATTERNS = [
  /#43307a\b/i,
  /#6d4cc2\b/i,
  /#fde68a\b/i,
];

const SENTINEL_SCAN_EXTS = new Set(['.html', '.js', '.css', '.json']);
const BRAND_SCAN_EXTS = new Set(['.html', '.js', '.css']);

const SINGLE_SCO_PACKAGES = [
  {
    ticketId: 'ticket-01',
    demoHub: false,
    masteryScore: null,
    zipName: 'au-fp-admin-wb-v1-ticket-01.zip',
    manifestId: 'AU_FP_ADMIN_WB_V1_TICKET_01',
    orgId: 'ORG_AU_FP_ADMIN_WB_V1_TICKET_01',
    itemId: 'ITEM_AU_FP_ADMIN_WB_V1_TICKET_01',
    title: 'Level 1 Foundational — New Client File Check (Before Advice Starts)',
  },
  {
    ticketId: 'ticket-02',
    demoHub: false,
    masteryScore: null,
    zipName: 'au-fp-admin-wb-v1-ticket-02.zip',
    manifestId: 'AU_FP_ADMIN_WB_V1_TICKET_02',
    orgId: 'ORG_AU_FP_ADMIN_WB_V1_TICKET_02',
    itemId: 'ITEM_AU_FP_ADMIN_WB_V1_TICKET_02',
    title: 'Level 2 Intermediate — Super Rollover, Insurance Replacement & Tax Deduction Notice',
  },
  {
    ticketId: 'ticket-03',
    demoHub: false,
    masteryScore: null,
    zipName: 'au-fp-admin-wb-v1-ticket-03.zip',
    manifestId: 'AU_FP_ADMIN_WB_V1_TICKET_03',
    orgId: 'ORG_AU_FP_ADMIN_WB_V1_TICKET_03',
    itemId: 'ITEM_AU_FP_ADMIN_WB_V1_TICKET_03',
    title: 'Level 3 Advanced — Investment Account Setup, Ongoing Fees & Direct Client Email',
  },
  {
    ticketId: 'ticket-04',
    demoHub: false,
    masteryScore: null,
    zipName: 'au-fp-admin-wb-v2-ticket-04.zip',
    manifestId: 'AU_FP_ADMIN_WB_V2_TICKET_04',
    orgId: 'ORG_AU_FP_ADMIN_WB_V2_TICKET_04',
    itemId: 'ITEM_AU_FP_ADMIN_WB_V2_TICKET_04',
    title: 'Level 1 Foundational — Document Filing, Naming Hygiene & Wrong-Client PII Quarantine',
  },
  {
    ticketId: 'ticket-05',
    demoHub: false,
    masteryScore: null,
    zipName: 'au-fp-admin-wb-v2-ticket-05.zip',
    manifestId: 'AU_FP_ADMIN_WB_V2_TICKET_05',
    orgId: 'ORG_AU_FP_ADMIN_WB_V2_TICKET_05',
    itemId: 'ITEM_AU_FP_ADMIN_WB_V2_TICKET_05',
    title: 'Level 2 Intermediate — Pre-Advice Product Research & Data Pack Prep',
  },
  {
    ticketId: 'ticket-06',
    demoHub: false,
    masteryScore: null,
    zipName: 'au-fp-admin-wb-v2-ticket-06.zip',
    manifestId: 'AU_FP_ADMIN_WB_V2_TICKET_06',
    orgId: 'ORG_AU_FP_ADMIN_WB_V2_TICKET_06',
    itemId: 'ITEM_AU_FP_ADMIN_WB_V2_TICKET_06',
    title: 'Level 2 Intermediate — Investment & Retail Insurance Application QA',
  },
  {
    ticketId: 'ticket-07',
    demoHub: false,
    masteryScore: null,
    zipName: 'au-fp-admin-wb-v2-ticket-07.zip',
    manifestId: 'AU_FP_ADMIN_WB_V2_TICKET_07',
    orgId: 'ORG_AU_FP_ADMIN_WB_V2_TICKET_07',
    itemId: 'ITEM_AU_FP_ADMIN_WB_V2_TICKET_07',
    title: 'Level 3 Advanced — Specialist Lodgments (Off-Market ASX Transfer & Investment Bond Top-Up)',
  },
  {
    ticketId: null,
    demoHub: true,
    masteryScore: null,
    zipName: 'au-fp-admin-wb-v1-hub-demo.zip',
    manifestId: 'AU_FP_ADMIN_WB_V1_HUB_DEMO',
    orgId: 'ORG_AU_FP_ADMIN_WB_V1_HUB_DEMO',
    itemId: 'ITEM_AU_FP_ADMIN_WB_V1_HUB_DEMO',
    title: 'AU FP Admin Operations Workbench — Trainer Walkthrough Hub (All 7 Cases)',
  },
];

const IGNORED_FILES = new Set(['imsmanifest.xml', '.DS_Store', 'Thumbs.db']);

function escapeXml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function buildSingleScoManifestXml(pkg, distFiles) {
  const fileTags = distFiles.map((f) => `      <file href="${escapeXml(f)}"/>`).join('\n');
  const masteryTag =
    pkg.masteryScore !== null
      ? `\n        <adlcp:masteryscore>${pkg.masteryScore}</adlcp:masteryscore>`
      : '';

  return `<?xml version="1.0" encoding="UTF-8"?>
<manifest identifier="${escapeXml(pkg.manifestId)}" version="1.0.0"
          xmlns="http://www.imsproject.org/xsd/imscp_rootv1p1p2"
          xmlns:adlcp="http://www.adlnet.org/xsd/adlcp_rootv1p2"
          xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
          xsi:schemaLocation="http://www.imsproject.org/xsd/imscp_rootv1p1p2 imscp_rootv1p1p2.xsd
                              http://www.adlnet.org/xsd/adlcp_rootv1p2 adlcp_rootv1p2.xsd">
  <metadata>
    <schema>ADL SCORM</schema>
    <schemaversion>1.2</schemaversion>
  </metadata>
  <organizations default="${escapeXml(pkg.orgId)}">
    <organization identifier="${escapeXml(pkg.orgId)}">
      <title>${escapeXml(pkg.title)}</title>
      <item identifier="${escapeXml(pkg.itemId)}" identifierref="RES_APP">
        <title>${escapeXml(pkg.title)}</title>${masteryTag}
      </item>
    </organization>
  </organizations>
  <resources>
    <resource identifier="RES_APP" type="webcontent" adlcp:scormtype="sco" href="index.html">
${fileTags}
    </resource>
  </resources>
</manifest>
`;
}

function validateManifestXml(xml, pkg, distFiles) {
  if (!xml.includes(`identifier="${pkg.manifestId}"`)) {
    throw new Error(`Manifest missing identifier "${pkg.manifestId}".`);
  }
  if (!xml.includes(`identifier="${pkg.itemId}"`)) {
    throw new Error(`Manifest missing item identifier "${pkg.itemId}".`);
  }
  if (!xml.includes('adlcp:scormtype="sco"')) {
    throw new Error(`Manifest for ${pkg.zipName} missing lowercase adlcp:scormtype="sco".`);
  }
  if (xml.includes('scormType=')) {
    throw new Error(`Manifest for ${pkg.zipName} contains non-compliant camelCase scormType=.`);
  }
  if (
    pkg.masteryScore !== null &&
    !xml.includes(`<adlcp:masteryscore>${pkg.masteryScore}</adlcp:masteryscore>`)
  ) {
    throw new Error(`Manifest for ${pkg.zipName} missing masteryscore ${pkg.masteryScore}.`);
  }
  if (pkg.masteryScore === null && xml.includes('adlcp:masteryscore')) {
    throw new Error(`Manifest for ${pkg.zipName} must omit <adlcp:masteryscore>.`);
  }
  const itemMatches = xml.match(/<item\b/g) ?? [];
  if (itemMatches.length !== 1) {
    throw new Error(
      `Single-SCO manifest for ${pkg.zipName} must have exactly 1 <item>, found ${itemMatches.length}.`,
    );
  }
  const fileHrefMatches = [...xml.matchAll(/<file href="([^"]+)"\/>/g)].map((m) => m[1]);
  if (fileHrefMatches.length !== distFiles.length) {
    throw new Error(
      `Manifest <file> count (${fileHrefMatches.length}) does not match staged files (${distFiles.length}).`,
    );
  }
  for (const rel of distFiles) {
    if (!fileHrefMatches.includes(escapeXml(rel))) {
      throw new Error(`Manifest missing <file href="${rel}"/>.`);
    }
  }
}

function verifyRelativeAssetPaths(stageDir) {
  const indexHtml = fs.readFileSync(path.join(stageDir, 'index.html'), 'utf-8');
  if (/(?:src|href)=["']\/assets\//i.test(indexHtml)) {
    throw new Error('index.html contains root-relative /assets/ path instead of ./assets/.');
  }
  if (!/(?:src|href)=["']\.\/assets\//i.test(indexHtml)) {
    throw new Error('index.html does not contain expected ./assets/ relative path.');
  }
}

function scanDirForTier2Sentinels(stageDir) {
  const relFiles = collectBuildFiles(stageDir, stageDir, IGNORED_FILES);
  const violations = [];

  for (const rel of relFiles) {
    const ext = path.extname(rel).toLowerCase();
    if (!SENTINEL_SCAN_EXTS.has(ext)) continue;
    const content = fs.readFileSync(path.join(stageDir, rel), 'utf-8');
    for (const sentinel of TIER2_SENTINELS) {
      if (content.includes(sentinel)) {
        violations.push(`${rel}: leaked Tier 2 sentinel "${sentinel}"`);
      }
    }
  }

  if (violations.length > 0) {
    throw new Error(`Tier 2 sentinel leak check failed:\n${violations.join('\n')}`);
  }
}

function scanDirForPortfolioBrandLeaks(stageDir) {
  const relFiles = collectBuildFiles(stageDir, stageDir, IGNORED_FILES);
  const violations = [];

  for (const rel of relFiles) {
    const ext = path.extname(rel).toLowerCase();
    if (!BRAND_SCAN_EXTS.has(ext)) continue;
    const content = fs.readFileSync(path.join(stageDir, rel), 'utf-8');
    for (const pattern of PORTFOLIO_BRAND_HEX_PATTERNS) {
      if (pattern.test(content)) {
        violations.push(`${rel}: leaked portfolio brand hex matching ${pattern}`);
      }
    }
  }

  if (violations.length > 0) {
    throw new Error(`Branded SCORM dual-brand isolation check failed:\n${violations.join('\n')}`);
  }
}

function main() {
  if (!fs.existsSync(VITE_BIN)) {
    throw new Error(`Vite CLI not found at ${VITE_BIN}. Run npm install first.`);
  }

  // Default to branded safety ON for SCORM builds; pass --allow-unbranded only for explicit neutral fallback
  const allowUnbranded = process.argv.includes('--allow-unbranded');
  const requireBrand = process.argv.includes('--require-brand') || !allowUnbranded;
  const rawLocalTheme = fs.existsSync(LOCAL_SCORM_THEME_PATH)
    ? fs.readFileSync(LOCAL_SCORM_THEME_PATH, 'utf-8').trim()
    : '';
  const hasLocalScormTheme = rawLocalTheme.length > 0;

  if (requireBrand && !hasLocalScormTheme) {
    console.error(
      `[FAIL] Branded SCORM safety enforced, but ${LOCAL_SCORM_THEME_PATH} is missing or empty. Pass --allow-unbranded only if intentional.`,
    );
    console.log('\nSTATUS: FAIL | Failed: 1 | Total: 0');
    process.exit(1);
  }

  if (hasLocalScormTheme && /^(?:---|##\s|```)/m.test(rawLocalTheme)) {
    console.error(
      `[FAIL] ${LOCAL_SCORM_THEME_PATH} contains stray markdown wrapper lines.`,
    );
    console.log('\nSTATUS: FAIL | Failed: 1 | Total: 0');
    process.exit(1);
  }

  console.log(
    `SCORM Theme Mode: ${
      hasLocalScormTheme
        ? 'Branded override active (src/styles/theme.scorm.local.css)'
        : 'Portfolio fallback (theme.scorm.local.css not present)'
    }`,
  );

  fs.mkdirSync(RELEASE_DIR, { recursive: true });

  let failed = 0;

  for (const pkg of SINGLE_SCO_PACKAGES) {
    const outZipPath = path.join(RELEASE_DIR, pkg.zipName);
    const stageSlug = pkg.ticketId ?? 'hub-demo';
    const stageDir = fs.mkdtempSync(path.join(os.tmpdir(), `scorm-${stageSlug}-`));

    try {
      const buildEnv = {
        ...process.env,
        VITE_BUILD_TARGET: 'scorm',
      };
      if (pkg.ticketId) {
        buildEnv.VITE_SCO_TICKET = pkg.ticketId;
        delete buildEnv.VITE_SCO_DEMO_HUB;
      } else {
        delete buildEnv.VITE_SCO_TICKET;
        buildEnv.VITE_SCO_DEMO_HUB = pkg.demoHub ? 'true' : 'false';
      }

      execFileSync(
        process.execPath,
        [VITE_BIN, 'build', '--outDir', stageDir, '--emptyOutDir'],
        {
          cwd: ROOT_DIR,
          stdio: 'pipe',
          env: buildEnv,
        },
      );

      verifyRelativeAssetPaths(stageDir);
      scanDirForExternalCdns(stageDir);
      scanDirForTier2Sentinels(stageDir);
      if (requireBrand || hasLocalScormTheme) {
        scanDirForPortfolioBrandLeaks(stageDir);
      }

      const distFiles = collectBuildFiles(stageDir, stageDir, IGNORED_FILES);
      const manifestXml = buildSingleScoManifestXml(pkg, distFiles);
      validateManifestXml(manifestXml, pkg, distFiles);
      fs.writeFileSync(path.join(stageDir, 'imsmanifest.xml'), manifestXml, 'utf-8');

      if (fs.existsSync(outZipPath)) {
        fs.rmSync(outZipPath, { force: true });
      }

      execFileSync('zip', ['-q', '-r', '-X', outZipPath, '.'], { cwd: stageDir });
      execFileSync('unzip', ['-tq', outZipPath]);

      const zipListing = execFileSync('unzip', ['-Z1', outZipPath], { encoding: 'utf-8' })
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);

      if (!zipListing.includes('imsmanifest.xml')) {
        throw new Error(`${pkg.zipName} does not contain imsmanifest.xml at ZIP root.`);
      }

      const sizeBytes = fs.statSync(outZipPath).size;
      const sizeKb = (sizeBytes / 1024).toFixed(1);
      console.log(
        `[PASS] ${pkg.zipName} — Manifest=${pkg.manifestId} | Files=${distFiles.length} + imsmanifest.xml | Size=${sizeKb} KB (${sizeBytes} B)`,
      );
    } catch (err) {
      failed += 1;
      console.error(
        `[FAIL] ${pkg.zipName} :: ${err instanceof Error ? err.message : String(err)}`,
      );
    } finally {
      fs.rmSync(stageDir, { recursive: true, force: true });
    }
  }

  const total = SINGLE_SCO_PACKAGES.length;
  const status = failed === 0 ? 'PASS' : 'FAIL';
  console.log(`\nSTATUS: ${status} | Failed: ${failed} | Total: ${total}`);

  if (failed > 0) {
    process.exit(1);
  }
}

main();
