'use strict';

function hashString8(input) {
  let hash = 0x811c9dc5;

  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }

  return (hash >>> 0).toString(16).padStart(8, '0');
}

function slugify(value) {
  if (typeof value !== 'string') {
    throw new TypeError('slugify expects a string value');
  }

  const slug = value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\+/g, ' plus ')
    .replace(/#/g, ' sharp ')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');

  if (slug) {
    return slug;
  }

  const trimmed = value.normalize('NFKC').trim();

  if (/[\p{L}\p{N}]/u.test(trimmed)) {
    return `item-${hashString8(trimmed)}`;
  }

  throw new Error(`Could not create a slug from "${value}"`);
}

if (require.main === module) {
  const input = process.argv.slice(2).join(' ');

  if (!input) {
    console.error('Usage: node scripts/slugify.js <text>');
    process.exit(1);
  }

  console.log(slugify(input));
}

module.exports = {
  slugify,
};
