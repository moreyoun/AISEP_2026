import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const read = file => fs.readFileSync(path.join(process.cwd(),file),'utf8');
test('delivered application references bundled assets and its actual module',()=>{
  const html=read('application/web/index.html');
  for(const match of html.matchAll(/(?:src|href)="([^"]+)"/gu)){
    const value=match[1];if(value.startsWith('#'))continue;
    assert.ok(value.startsWith('./'),'App assets must remain local: '+value);
    assert.ok(fs.existsSync(path.join(process.cwd(),'application/web',value)));
  }
  assert.match(html,/<html lang="en">/u);
  assert.match(html,/<title>Galaxy Phone Inspection<\/title>/u);
  assert.doesNotMatch(html,/Powered by AISEP|Account scenario|Select element/u);
  assert.match(html,/autocomplete="username"/u);
  assert.match(html,/autocomplete="current-password"/u);
});
test('appearance UI uses the authenticated workflow and does not issue legacy diagnostic operations',()=>{
  const app=read('application/web/app.mjs');
  assert.match(app,/\/api\/appearance\/commands/u);
  assert.match(app,/\/auth\/login/u);
  assert.match(app,/x-csrf-token/u);
  assert.match(app,/if-match/u);
  assert.match(app,/idempotency-key/u);
  assert.doesNotMatch(app,/\/api\/commands\/action\.inspection\.recordTest/u);
  assert.doesNotMatch(app,/localStorage\.setItem.*(?:password|roles)/iu);
});
test('HTML and browser-authored labels are English and original inputs stay text escaped',()=>{
  const html=read('application/web/index.html'),app=read('application/web/app.mjs');
  assert.doesNotMatch(html+app,/[\u4e00-\u9fff]/u);
  assert.match(app,/esc\(evidence\.note\)/u);
  assert.match(app,/esc\(opinion\.rationale\)/u);
  assert.match(app,/esc\(row\.finding\)/u);
  assert.match(html,/role="status" aria-live="polite"/u);
});
