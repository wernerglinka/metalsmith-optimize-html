# Metalsmith Optimize HTML

[![metalsmith: plugin][metalsmith-badge]][metalsmith-url]
[![npm: version][npm-badge]][npm-url]
[![license: MIT][license-badge]][license-url]
[![Coverage][coverage-badge]][coverage-url]
[![ESM][modules-badge]][npm-url]

> A Metalsmith plugin for optimizing and minifying HTML files

A modern, modular HTML optimizer for Metalsmith that reduces file sizes by removing unnecessary whitespace, comments, and redundant markup while preserving functionality.

## Features

- **High Performance**: Single-pass tokenizer architecture processes HTML in linear time, avoiding the exponential backtracking of regex-based approaches
- **Modular Architecture**: Enable only the optimizations you need
- **Safe Optimizations**: Preserves functionality while reducing file size
- **Comprehensive Options**: Fine-grained control over optimizations
- **Tag Exclusion**: Exclude specific tags from optimization
- **Validation**: Robust input validation with helpful error messages
- **ESM-only**, requires Node >= 22. CommonJS projects on Node 22.12 or newer can still load it; the plugin is the `default` property of the loaded module.

## Why this plugin?

[Metalsmith HTML Minifier](https://github.com/whymarrh/metalsmith-html-minifier) was historically the standard plugin for HTML optimization, but it became abandoned with security issues. This plugin is built from scratch with modern JavaScript practices, a functional approach, and minimal dependencies. It offers more granular control over optimizations while maintaining better security and compatibility with current projects.

## Performance

The whitespace optimizer uses a single-pass tokenizer that splits HTML into tags and text segments once, then processes everything through linear token array scans. This avoids the complex backreference regex patterns and iterative loops that can cause catastrophic backtracking on real-world content with many inline elements and nested formatting.

On a real-world production site, this architecture reduced HTML optimization time from over 15 seconds to under 51 milliseconds — a 300x improvement.

## Installation

```bash
npm install metalsmith-optimize-html
```

This package is **ESM-only** and requires Node >= 22. CommonJS projects on Node 22.12 or newer can still load it, because Node can load ES modules from CommonJS there; the plugin is the `default` property of the loaded module.

## Usage

### JavaScript API

```javascript
Metalsmith(import.meta.dirname).use(
  optimizeHTML({
    // options
    removeComments: true,
    removeTagSpaces: true
  })
);
```

### CLI Usage

In your `metalsmith.json`:

```json
{
  "plugins": {
    "metalsmith-optimize-html": {
      "removeComments": true,
      "removeTagSpaces": true,
      "simplifyDoctype": true
    }
  }
}
```

## Examples

### Basic Usage

```javascript
import Metalsmith from 'metalsmith';
import optimizeHTML from 'metalsmith-optimize-html';

Metalsmith(import.meta.dirname)
  .use(
    optimizeHTML({
      removeComments: true,
      removeTagSpaces: true
    })
  )
  .build((err) => {
    if (err) throw err;
    console.log('Build complete!');
  });
```

### Aggressive Optimization

Enable all optimizations for maximum compression:

```javascript
Metalsmith(import.meta.dirname)
  .use(
    optimizeHTML({
      aggressive: true
    })
  )
  .build();
```

### Custom Configuration

Fine-tune specific optimizations:

```javascript
Metalsmith(import.meta.dirname)
  .use(
    optimizeHTML({
      removeComments: true,
      removeTagSpaces: true,
      normalizeBooleanAttributes: true,
      cleanUrlAttributes: true,
      removeProtocols: true,
      removeDefaultAttributes: true,
      simplifyDoctype: true,
      safeRemoveAttributeQuotes: true,
      pattern: '**/*.html', // Only process HTML files
      excludeTags: ['pre', 'code'] // Preserve content in these tags
    })
  )
  .build();
```

### With Site-wide Configuration

Use Metalsmith metadata for global settings. The plugin reads `metadata().htmlOptimization` on every build and accepts the same options there, including `aggressive`. Options passed to the plugin take precedence over the metadata, and the metadata takes precedence over the `aggressive` preset and the defaults. Invalid values in the metadata fail the build.

```javascript
Metalsmith(import.meta.dirname)
  .metadata({
    htmlOptimization: {
      removeComments: true,
      removeTagSpaces: true
    }
  })
  .use(
    optimizeHTML({
      // Plugin options override metadata settings
      removeTagSpaces: false,
      simplifyDoctype: true
    })
  )
  .build();
```

### Production vs Development

```javascript
const isProduction = process.env.NODE_ENV === 'production';

Metalsmith(import.meta.dirname)
  .use(
    optimizeHTML({
      aggressive: isProduction,
      removeComments: isProduction,
      // Keep readable formatting in development
      removeTagSpaces: isProduction
    })
  )
  .build();
```

### Before and After

**Input HTML:**

```html
<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html>
  <head>
    <!-- This is a comment -->
    <title>My Website</title>
    <script type="text/javascript" src="app.js"></script>
  </head>
  <body>
    <div class="container" id="main">
      <p>Hello world!</p>
      <input type="checkbox" checked="checked" />
    </div>
  </body>
</html>
```

**Output HTML (with aggressive optimization):**

<!-- prettier-ignore -->
```html
<!DOCTYPE html><html><head><title>My Website</title><script src=app.js></script></head><body><div class=container id=main><p>Hello world!</p><input type=checkbox checked /></div></body></html>
```

The output is a single line: whitespace between tags is removed, the comment and the default `type` are gone, and quotes are dropped where the value allows it.

## Options

The plugin validates all options for correct types and will throw detailed error messages if invalid options are provided. This helps catch configuration mistakes early.

### File selection

**pattern**: string (default: `'**/*.html'`)

- Glob pattern for the files to process. Files that do not match are left alone.

**excludeTags**: string[] (default: `[]`)

- Tag names whose elements are passed through untouched, including their attributes and everything inside them. Names are matched literally and case-insensitively. An excluded element must have a closing tag, and nesting an element inside another of the same name is not supported.

### Core Optimization (Always On)

#### Whitespace normalization

- Collapses multiple whitespace to single space
- Removes whitespace between HTML tags
- Maintains contextual spacing around inline elements (`<a>`, `<span>`, `<em>`, `<strong>`, etc.)
- Preserves whitespace in `<pre>`, `<code>`, `<textarea>`, `<script>`, `<style>` tags
- Handles nested inline elements correctly

### Optional Optimizations

**removeComments**: boolean (default: false)

- Removes all HTML comments

```html
<!-- This comment will be removed -->
```

**removeTagSpaces**: boolean (default: false)

- Removes extra spaces inside HTML tags
- Normalizes spaces between attributes

<!-- prettier-ignore -->
```html
<div   class="example"    id="test"  >
<!-- becomes -->
<div class="example" id="test">
```

**removeDefaultAttributes**: boolean (default: false)

- Removes common default attributes that browsers assume anyway

```html
<script type="text/javascript" src="main.js">
<link type="text/css" rel="stylesheet">
<form method="get">
<input type="text">
<!-- becomes -->
<script src="main.js">
<link rel="stylesheet">
<form>
<input>
```

**normalizeBooleanAttributes**: boolean (default: false)

- Normalizes boolean attributes to their shorter form

<!-- prettier-ignore -->
```html
<input type="checkbox" checked="checked" disabled="disabled">
<select multiple="multiple">
<!-- becomes -->
<input type="checkbox" checked disabled>
<select multiple>
```

**cleanUrlAttributes**: boolean (default: false)

- Cleans URLs in `href`, `src`, `action`, `srcset`, `data`, `xmlns` and `xlink:href`, and in the `content` of `og:url` and `twitter:url` meta tags
- Removes whitespace from the URL and also strips a leading `http:` or `https:`, so the result is protocol-relative even when `removeProtocols` is off
- In `srcset`, runs of whitespace are collapsed to one space, because the space separates a URL from its descriptor
- `data:` URIs are only trimmed; their content is left alone

<!-- prettier-ignore -->
```html
<a href="  https://example.com/page   ">
<!-- becomes -->
<a href="//example.com/page">
```

**cleanDataAttributes**: boolean (default: false)

- Normalizes whitespace in data-\* attribute values
- Re-serializes valid JSON in data attributes in its compact form
- Removes data attributes whose value is empty

<!-- prettier-ignore -->
```html
<div data-config='{ "key" :  "value" }'>
<!-- becomes -->
<div data-config='{"key":"value"}'>
```

**removeEmptyAttributes**: boolean (default: false)

- Removes attributes with empty values

<!-- prettier-ignore -->
```html
<div id="" class="   " data-value="">
<!-- becomes -->
<div>
```

**removeProtocols**: boolean (default: false)

- Converts URLs to protocol-relative URLs
- Preserves protocols in links with `rel="external"`

- Applies to `href`, `src`, `action` and the `content` of every meta tag, so canonical links and Open Graph URLs such as `og:url` and `og:image` become protocol-relative as well. Some consumers of those tags expect absolute URLs; leave this option off, or exclude the tags, if that matters for your site

<!-- prettier-ignore -->
```html
<a href="https://example.com">
<a href="http://example.com" rel="external">
<!-- becomes -->
<a href="//example.com">
<a href="http://example.com" rel="external">
```

**simplifyDoctype**: boolean (default: false)

- Replaces any DOCTYPE declaration with `HTML5 DOCTYPE`

```html
<!DOCTYPE html PUBLIC "-//W3C//DTD HTML 4.01//EN" "http://www.w3.org/TR/html4/strict.dtd">
<!-- becomes -->
<!DOCTYPE html>
```

**safeRemoveAttributeQuotes**: boolean (default: false)

- Only removes quotes if value contains no special characters
- Preserves quotes for values with spaces, brackets, etc.

<!-- prettier-ignore -->
```html
<div class="example" id="test" title="two words" data-value='{"key":"value"}'>
<!-- becomes -->
<div class=example id=test title="two words" data-value='{"key":"value"}'>
```

**aggressive**: boolean (default: false)

- Enables these optimizations with a single option:
  - removeComments
  - removeTagSpaces
  - removeDefaultAttributes
  - normalizeBooleanAttributes
  - cleanUrlAttributes
  - cleanDataAttributes
  - removeProtocols
  - simplifyDoctype
  - safeRemoveAttributeQuotes
- `removeEmptyAttributes` is not part of the preset; enable it separately if you want it

```javascript
Metalsmith(import.meta.dirname).use(optimizeHTML({ aggressive: true }));
```

An explicit setting still wins over the preset:

```javascript
Metalsmith(import.meta.dirname).use(
  optimizeHTML({
    aggressive: true,
    removeComments: false // This override will be respected
  })
);
```

## Debugging

Debug messages can be enabled by setting the DEBUG environment variable.

```js
metalsmith.env( 'DEBUG', 'metalsmith-optimize-html' );
```

## Limitations and Edge Cases

### Malformed HTML Comments

- The plugin cannot safely handle nested or malformed HTML comments
- If a comment is not properly closed, it might affect subsequent content

### Preserved Content

- Content within `<pre>`, `<code>`, `<textarea>`, `<script>`, and `<style>` tags is preserved
- Whitespace and formatting within these tags remains untouched

### URL Processing

- Protocol removal only affects `http://` and `https://` protocols
- Other protocols (`ftp://`, `ws://`, etc.) remain unchanged
- Handles URLs in meta tags (`og:url`, `twitter:url`, `canonical`)
- Processes SVG attributes (`xmlns`, `xlink:href`, `href`, `src`)

### Data Attributes

- A value that looks like JSON but does not parse is treated as a plain string: its whitespace is collapsed and it keeps its original quote character

### Regex-based processing

- The optimizers work on the HTML text with patterns, not on a parsed document. A `>` inside an attribute value ends the tag as far as they are concerned, and such a tag may be optimized incorrectly. Put markup like that inside a tag listed in `excludeTags`.

### Files that cannot be optimized

- If an optimizer throws on a file, that file is written out unchanged and the build continues. The skip is reported only in the debug output.

## Test Coverage

This project maintains high statement and line coverage for the source code. Coverage is measured with Node's native test runner (`node --test --experimental-test-coverage`).

| Statements | Branches | Functions | Lines |
| ---------- | -------- | --------- | ----- |
| 95%        | 89%      | 95%       | 95%   |

## Author

[werner@glinka.co](https://github.com/wernerglinka)

## License

[MIT](LICENSE)

## Development transparency

Portions of this project were developed with the assistance of AI tools including Claude and Claude Code. These tools were used to:

- Generate or refactor code
- Assist with documentation
- Troubleshoot bugs and explore alternative approaches

All AI-assisted code has been reviewed and tested to ensure it meets project standards. See the included [CLAUDE.md](CLAUDE.md) file for more details.

[npm-badge]: https://img.shields.io/npm/v/metalsmith-optimize-html.svg
[npm-url]: https://www.npmjs.com/package/metalsmith-optimize-html
[metalsmith-badge]: https://img.shields.io/badge/metalsmith-plugin-green.svg?longCache=true
[metalsmith-url]: https://metalsmith.io
[license-badge]: https://img.shields.io/github/license/wernerglinka/metalsmith-optimize-html
[license-url]: LICENSE
[coverage-badge]: https://img.shields.io/badge/test%20coverage-98%25-brightgreen
[coverage-url]: https://github.com/wernerglinka/metalsmith-optimize-html/blob/main/README.md#test-coverage
[modules-badge]: https://img.shields.io/badge/module-ESM-blue
