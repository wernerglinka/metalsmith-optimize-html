/**
 * Regression tests for cases where an optimizer corrupted content, and for
 * how plugin options and site metadata combine.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import Metalsmith from 'metalsmith';
import optimizeHTML from '../src/index.js';

/**
 * Run the plugin over one HTML string with a real Metalsmith instance.
 * @param {Object} options - Plugin options
 * @param {string} html - Input HTML
 * @param {Object} [metadata] - Metalsmith metadata to set before the run
 * @returns {Promise<string>} Optimized HTML
 */
async function run(options, html, metadata) {
  const files = { 'page.html': { contents: Buffer.from(html) } };
  const metalsmith = Metalsmith(import.meta.dirname);
  if (metadata) {
    metalsmith.metadata(metadata);
  }
  await new Promise((resolve, reject) => {
    optimizeHTML(options)(files, metalsmith, (err) => (err ? reject(err) : resolve()));
  });
  return files['page.html'].contents.toString();
}

describe('content integrity', () => {
  it('restores excluded tags that contain dollar sequences unchanged', async () => {
    const code = "<code>price $$5 and $& and $'x and $1</code>";
    const result = await run({ excludeTags: ['code'] }, `<p>a</p> ${code} <p>b</p>`);
    assert.ok(result.includes(code), result);
  });

  it('treats excludeTags entries as literal tag names', async () => {
    const result = await run({ excludeTags: ['x.y'] }, '<p>a</p>   <xzy>  keep   me  </xzy>');
    assert.ok(!result.includes('  keep   me  '), 'a regex wildcard in a tag name must not match other tags');
  });

  it('leaves an inline SVG data URI intact when cleaning URL attributes', async () => {
    const img = `<img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1 1'%3E%3C/svg%3E" alt="x">`;
    const result = await run({ cleanUrlAttributes: true }, `<p>${img}</p>`);
    assert.ok(result.includes(img), result);
  });

  it('keeps the separators in srcset', async () => {
    const result = await run(
      { cleanUrlAttributes: true },
      '<img srcset="  a.jpg 1x,\n   b.jpg   2x " src="a.jpg" alt="">'
    );
    assert.ok(result.includes('srcset="a.jpg 1x, b.jpg 2x"'), result);
  });

  it('keeps the original quote on a URL value that contains the other quote', async () => {
    const result = await run({ cleanUrlAttributes: true }, `<a href='/search?q="x"'>t</a>`);
    assert.ok(result.includes(`href='/search?q="x"'`), result);
  });

  it('keeps the original quote on a data attribute that contains double quotes', async () => {
    const result = await run({ cleanDataAttributes: true }, `<p data-label='say "hi"'>x</p>`);
    assert.ok(result.includes(`data-label='say "hi"'`), result);
  });

  it('does not let an apostrophe inside JSON end a data attribute', async () => {
    const result = await run({ cleanDataAttributes: true }, `<p data-config='{"t":"it\\u0027s"}'>x</p>`);
    assert.ok(result.includes(`data-config='{"t":"it&#39;s"}'`), result);
  });
});

describe('options and site metadata', () => {
  const html = '<p>a</p><!-- note --><p>b</p>';

  it('lets metadata.htmlOptimization enable an optimizer', async () => {
    const result = await run({}, html, { htmlOptimization: { removeComments: true } });
    assert.equal(result, '<p>a</p><p>b</p>');
  });

  it('lets metadata.htmlOptimization turn on the aggressive preset', async () => {
    const result = await run({}, html, { htmlOptimization: { aggressive: true } });
    assert.equal(result, '<p>a</p><p>b</p>');
  });

  it('gives plugin options precedence over metadata', async () => {
    assert.equal(
      await run({ removeComments: true }, html, { htmlOptimization: { removeComments: false } }),
      '<p>a</p><p>b</p>'
    );
    assert.equal(await run({ removeComments: false }, html, { htmlOptimization: { removeComments: true } }), html);
  });

  it('does not carry metadata from one build into the next', async () => {
    const plugin = optimizeHTML();
    const build = async (metadata) => {
      const files = { 'page.html': { contents: Buffer.from(html) } };
      const metalsmith = Metalsmith(import.meta.dirname);
      metalsmith.metadata(metadata);
      await new Promise((resolve, reject) => plugin(files, metalsmith, (err) => (err ? reject(err) : resolve())));
      return files['page.html'].contents.toString();
    };
    assert.equal(await build({ htmlOptimization: { removeComments: true } }), '<p>a</p><p>b</p>');
    assert.equal(await build({}), html);
  });

  it('fails the build on invalid metadata.htmlOptimization', async () => {
    await assert.rejects(run({}, html, { htmlOptimization: { removeComments: 'yes' } }), /metadata\.htmlOptimization/);
  });
});
