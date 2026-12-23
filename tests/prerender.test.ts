import assert from 'node:assert/strict';
import { test } from 'node:test';
import { build } from 'vite';

test('The Pages build includes the editor and gradient before JavaScript runs.', async () => {
  const result = await build({
    base: '/gradspan/',
    logLevel: 'silent',
    build: { write: false },
  });
  assert.ok('output' in result);
  const page = result.output.find(file => file.fileName === 'index.html');
  assert.ok(page?.type === 'asset');
  const html = String(page.source);

  assert.match(html, /<h1>gradspan<\/h1>/i);
  assert.match(html, /<main [^>]*id="builder"/);
  assert.match(html, /<iframe [^>]*srcdoc="[^"]*radial-gradient\(/i);
  assert.match(html, /href="\/gradspan\/LICENSE.txt"/);
  assert.match(html, /<script [^>]*src="\/gradspan\/assets\/[^"]+\.js"/);
});
