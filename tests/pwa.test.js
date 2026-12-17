const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "manifest.json"), "utf8"));
const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");

test("index.html has zero external CDN dependencies", () => {
  assert.doesNotMatch(html, /cdn\.tailwindcss\.com/i);
  assert.doesNotMatch(html, /cdn\.jsdelivr\.net/i);
  assert.doesNotMatch(html, /fonts\.googleapis\.com/i);
  assert.doesNotMatch(html, /fonts\.gstatic\.com/i);
  assert.match(html, /href="\.\/assets\/tailwind\.min\.css"/);
  assert.match(html, /href="\.\/assets\/fonts\.css"/);
  assert.match(html, /src="\.\/assets\/confetti\.browser\.min\.js"/);
});

test("manifest.json passes Lighthouse PWA installability requirements", () => {
  assert.ok(manifest.name && manifest.name.length > 0);
  assert.ok(manifest.short_name && manifest.short_name.length > 0);
  assert.equal(manifest.start_url, "./index.html");
  assert.equal(manifest.scope, "./");
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.orientation, "any");
  assert.match(manifest.theme_color, /^#[0-9a-fA-F]{6}$/);
  assert.match(manifest.background_color, /^#[0-9a-fA-F]{6}$/);

  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 4);
  for (const icon of manifest.icons) {
    assert.notEqual(icon.purpose, "any maskable", "Icon purposes must be declared separately");
    const iconPath = path.join(ROOT, icon.src.replace(/^\.\//, ""));
    assert.ok(fs.existsSync(iconPath), `Missing icon file: ${icon.src}`);
  }
  const combos = new Set(manifest.icons.map((i) => `${i.sizes}:${i.purpose}`));
  for (const required of ["192x192:any", "192x192:maskable", "512x512:any", "512x512:maskable"]) {
    assert.ok(combos.has(required), `Missing required icon entry ${required}`);
  }
});

test("index.html declares exactly one static manifest link and iOS safe-area support", () => {
  const manifestLinks = html.match(/<link[^>]+rel=["']manifest["'][^>]*>/gi) || [];
  assert.equal(manifestLinks.length, 1);
  assert.doesNotMatch(html, /data:application\/manifest\+json/i);
  assert.match(html, /viewport-fit=cover/);
  assert.match(html, /env\(safe-area-inset-top/);
  assert.match(html, /env\(safe-area-inset-bottom/);
});

test("sw.js precache list exists on disk and includes versioned cleanup", () => {
  assert.match(sw, /CACHE_VERSION\s*=/);
  assert.match(sw, /caches\.delete\(/);
  assert.match(sw, /self\.skipWaiting\(\)/);
  assert.match(sw, /self\.clients\.claim\(\)/);

  const match = sw.match(/PRECACHE_ASSETS\s*=\s*\[([\s\S]*?)\]/);
  assert.ok(match, "PRECACHE_ASSETS array must exist in sw.js");
  const entries = [...match[1].matchAll(/['"]([^'"]+)['"]/g)].map((m) => m[1]);
  assert.ok(entries.length >= 9, "PRECACHE_ASSETS should list all local static assets");

  for (const entry of entries) {
    if (entry === "./") continue;
    const filePath = path.join(ROOT, entry.replace(/^\.\//, ""));
    assert.ok(fs.existsSync(filePath), `Precache asset missing on disk: ${entry}`);
    assert.ok(fs.statSync(filePath).size > 0, `Precache asset is empty: ${entry}`);
  }
});

test("inline script syntax is valid and preserves all 15 Gyeongju places + IndexedDB photo storage", () => {
  const scriptMatches = [...html.matchAll(/<script(?:\s+[^>]*)?>([\s\S]*?)<\/script>/gi)]
    .map((m) => m[1])
    .filter((code) => code.trim().length > 0);
  assert.equal(scriptMatches.length, 1, "Expected 1 inline script block");

  const inlineScript = scriptMatches[0];
  assert.doesNotThrow(() => new Function(inlineScript), "Inline JS must parse cleanly");

  // Verify IndexedDB photo store & camera input
  assert.match(inlineScript, /gyeongju_kids_photos_db/);
  assert.match(inlineScript, /savePhotoToDB/);
  assert.match(inlineScript, /hydratePhotosFromDB/);
  assert.match(inlineScript, /capture="environment"/);

  // Verify 15 places & key features
  const placeIds = [...inlineScript.matchAll(/^\s*id:\s*(\d+),/gm)].map((m) => Number(m[1]));
  assert.equal(placeIds.length, 15, "Must preserve all 15 Gyeongju historic sites");
  assert.match(inlineScript, /대릉원/);
  assert.match(inlineScript, /국립경주박물관/);
  assert.match(inlineScript, /불국사/);
  assert.match(inlineScript, /동궁과 월지/);
  assert.match(inlineScript, /downloadPhotoCollage/);
  assert.match(inlineScript, /openGiftModal/);
  assert.match(inlineScript, /openSnackModal/);
  assert.match(inlineScript, /openParentsModal/);
  assert.match(inlineScript, /PARENTS_PIN\s*=\s*"9431"/);
  assert.match(inlineScript, /renderParentsAnswers/);
  assert.match(inlineScript, /renderParentsGifts/);
  assert.match(inlineScript, /renderParentsSnacks/);
});

test("mobile ergonomics, 4-tab bottom nav, and PIN-locked unified parents hub with sound/install are wired", () => {
  // Global CSS ergonomics
  assert.match(html, /overflow-x:\s*clip/);
  assert.match(html, /font-size:\s*16px\s*!important/);
  assert.match(html, /\.modal-sheet\s*\{/);
  assert.match(html, /\.modal-scroll\s*\{/);
  assert.match(html, /\.mobile-bottom-nav\s*\{/);

  // Visual simplification: vivid card gradients & large winter route banner removed
  assert.doesNotMatch(html, /bg-gradient-to-r \$\{place\.color\}/);
  assert.doesNotMatch(html, /id="winter-route-banner"/);
  assert.match(html, /id="winter-course-note"/);

  // Fixed 4-tab bottom navigation bar
  assert.match(html, /<nav[^>]+id="mobile-bottom-nav"/);
  assert.match(html, /id="tab-home"/);
  assert.match(html, /id="tab-stamp"/);
  assert.match(html, /id="tab-album"/);
  assert.match(html, /id="tab-parents"/);
  assert.match(html, /id="btn-stamp-open-gifts"/);
  assert.match(html, /id="btn-stamp-open-snacks"/);

  // Sound & PWA install moved inside PIN-locked parents modal settings bar
  const parentsModalBlock = html.slice(html.indexOf('id="parents-modal"'), html.indexOf('id="stamp-modal"'));
  assert.match(parentsModalBlock, /id="parents-settings-bar"/);
  assert.match(parentsModalBlock, /id="btn-sound"/);
  assert.match(parentsModalBlock, /id="btn-install-pwa"/);
  assert.match(parentsModalBlock, /id="install-status-text"/);

  // Unified PIN-locked Parents Hub & removal of unprotected kid-facing edit/reset buttons
  assert.match(html, /id="parents-tabs"/);
  assert.match(html, /data-parent-tab="answers"/);
  assert.match(html, /data-parent-tab="gifts"/);
  assert.match(html, /data-parent-tab="snacks"/);
  assert.match(html, /id="btn-parents-reset"/);
  assert.match(html, /id="btn-gift-parent-settings"[^>]*>🔒 부모님 설정/);
  assert.match(html, /id="btn-snack-parent-settings"[^>]*>🔒 부모님 설정/);
  assert.doesNotMatch(html, /id="btn-toggle-gift-edit"/);
  assert.doesNotMatch(html, /id="btn-toggle-snack-edit"/);
  assert.doesNotMatch(html, /id="btn-reset"/);
});

test("step-based 1-mission-per-screen flow, anti-spam quiz cooldown, reward differentiation, and 2s hold confirmation", () => {
  // Step-based full-screen mobile mission modal & scroll reset
  assert.match(html, /h-\[100dvh\]/);
  assert.match(html, /1 \/ 4 · 눈으로 찾기/);
  assert.match(html, /2 \/ 4 · 퀴즈 1/);
  assert.match(html, /3 \/ 4 · 퀴즈 2/);
  assert.match(html, /4 \/ 4 · 포토 타임/);
  assert.match(html, /currentMissionStep/);
  assert.match(html, /goToMissionStep/);
  assert.match(html, /body\.scrollTop\s*=\s*0/);
  assert.match(html, /min-h-\[52px\]/);
  assert.match(html, /gap-3/);

  // Anti-spam quiz: 3s cooldown, no spoiler on wrong answer, gold vs stamp rewards, full lock after correct
  assert.match(html, /quizCooldownSec\s*=\s*3/);
  assert.match(html, /startQuizCooldown/);
  assert.match(html, /clearQuizCooldown/);
  assert.match(html, /q0Wrong/);
  assert.match(html, /q1Wrong/);
  assert.match(html, /q0Status/);
  assert.match(html, /q1Status/);
  assert.match(html, /"gold"\s*:\s*"stamp"/);
  assert.match(html, /다시 생각해 보자!/);
  assert.match(html, /isDisabled\s*=\s*true/);

  // 2-second hold confirmation helper wired to photo check, parent stamp, and gift settlement
  assert.match(html, /function attachHoldButton\(btn,\s*durationMs\s*=\s*2000/);
  assert.match(html, /attachHoldButton\(photoDoneBtn,\s*2000/);
  assert.match(html, /attachHoldButton\(parentStampBtn,\s*2000/);
  assert.match(html, /attachHoldButton\(btn,\s*2000/);
});

test("every getElementById reference in inline JS exists in HTML or modal templates", () => {
  const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(scriptMatch, "Inline script must exist");
  const script = scriptMatch[1];

  const referencedIds = [...new Set([...script.matchAll(/getElementById\(["']([^"']+)["']\)/g)].map((m) => m[1]))];
  const declaredIds = new Set([...html.matchAll(/id=["']([^"']+)["']/g)].map((m) => m[1]));

  const missing = referencedIds.filter((id) => !declaredIds.has(id));
  assert.deepEqual(missing, [], `Missing DOM IDs referenced by JS: ${missing.join(", ")}`);
});

test("sw.js CACHE_VERSION is updated to v2.1.0", () => {
  assert.match(sw, /CACHE_VERSION\s*=\s*['"]v2\.1\.0['"]/);
});


