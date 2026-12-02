/**
 * URL attributes optimization module
 * Cleans up URL values in attributes like href, src, action
 * @module url-attributes-optimizer
 */

export const urlAttributesOptimizer = {
  name: 'urlAttributes',
  optimize: (content, { cleanUrlAttributes = false } = {}) => {
    if (!cleanUrlAttributes) {
      return content;
    }

    const urlAttributes = new Set([
      // Standard attributes
      'href',
      'src',
      'action',
      'srcset',
      'data',
      // Meta tag URLs
      'content',
      // SVG attributes
      'xmlns',
      'xlink:href'
    ]);

    // Process tag by tag
    return content.replace(/<[^>]+>/g, (tag) => {
      // Don't process closing tags
      if (tag.startsWith('</')) {
        return tag;
      }

      // Clean URL attributes
      // The closing quote must be the one that opened the value, so that a
      // value containing the other kind of quote is read whole.
      return tag.replace(/\s([^\s=]+)=(["'])([\s\S]*?)\2/g, (match, name, quote, value) => {
        if (!urlAttributes.has(name)) {
          return match;
        }

        // For meta tags, only process URL-specific tags
        if (name === 'content' && !tag.includes('og:url') && !tag.includes('twitter:url')) {
          return match;
        }

        // For xlink:href with #, preserve the value
        if (name === 'xlink:href' && value.startsWith('#')) {
          return ` ${name}=${quote}${value.trim()}${quote}`;
        }

        const trimmed = value.trim();

        // A data: URI is content, not an address. Inline SVG in particular
        // contains spaces that belong to it.
        if (/^data:/i.test(trimmed)) {
          return ` ${name}=${quote}${trimmed}${quote}`;
        }

        // srcset is a list in which whitespace separates a URL from its
        // descriptor, so runs are collapsed instead of removed.
        if (name === 'srcset') {
          return ` ${name}=${quote}${trimmed.replace(/\s+/g, ' ')}${quote}`;
        }

        // Clean and normalize URL
        const cleanedValue = trimmed.replace(/\s+/g, '').replace(/^https?:/, '');

        return ` ${name}=${quote}${cleanedValue}${quote}`;
      });
    });
  }
};
