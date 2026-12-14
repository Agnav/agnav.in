#!/usr/bin/env node

/**
 * Build the small post index used by the browser at runtime.
 *
 * GitHub Pages cannot list a directory, so this runs during deployment.
 * The Markdown itself remains the source of truth; no CMS or server runs
 * in production.
 */
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const postsDir = path.join(root, 'content', 'posts');
const output = path.join(root, 'content', 'index.json');
const frontmatterPattern = /^---\s*\r?\n([\s\S]*?)\r?\n---\s*\r?\n?/;

function parseFrontmatter(markdown) {
  const match = markdown.match(frontmatterPattern);
  if (!match) return { fields: {}, body: markdown };

  const fields = {};
  let listField = '';
  let listGroup = '';
  for (const line of match[1].split(/\r?\n/)) {
    const field = line.match(/^([a-zA-Z_][\w-]*):\s*(.*)$/);
    if (field) {
      let value = field[2].trim();
      if (!value) {
        fields[field[1]] = [];
        listField = field[1];
        listGroup = '';
        continue;
      }
      if (
        value.length > 1 &&
        (value[0] === '"' || value[0] === "'") &&
        value.at(-1) === value[0]
      ) {
        value = value.slice(1, -1);
      }
      fields[field[1]] = value;
      listField = '';
      listGroup = '';
      continue;
    }

    const item = line.match(/^(\s*)-\s+(.*)$/);
    if (item && listField && Array.isArray(fields[listField])) {
      const indent = item[1].length;
      let value = item[2].trim();
      if (
        value.length > 1 &&
        (value[0] === '"' || value[0] === "'") &&
        value.at(-1) === value[0]
      ) {
        value = value.slice(1, -1);
      }
      if (indent <= 2 && /:$/.test(value)) {
        listGroup = value.replace(/:\s*$/, '').trim();
        fields[listField].push({ [listGroup]: [] });
      } else if (indent > 2 && listGroup) {
        const group = fields[listField][fields[listField].length - 1];
        if (Array.isArray(group[listGroup])) group[listGroup].push(value);
      } else {
        listGroup = '';
        fields[listField].push(value);
      }
    } else if (line.trim()) {
      listField = '';
      listGroup = '';
    }
  }

  return { fields, body: markdown.slice(match[0].length) };
}

function readMinutes(body) {
  const plain = body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/[#>*_`~|()[\]-]/g, ' ');
  const words = plain.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word));
  return Math.max(1, Math.round(words.length / 220));
}

const files = fs
  .readdirSync(postsDir, { withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name.endsWith('.md'))
  .map((entry) => entry.name);

const posts = files
  .map((filename) => {
    const markdown = fs.readFileSync(path.join(postsDir, filename), 'utf8');
    const { fields, body } = parseFrontmatter(markdown);
    if (/^(true|yes|1)$/i.test(fields.draft || '')) return null;

    const stem = filename.slice(0, -3);
    const slug = stem.replace(/^\d{4}-\d{2}-\d{2}-/, '');
    return {
      slug,
      title: fields.title || stem,
      description: fields.description || '',
      date: fields.date || stem.slice(0, 10),
      file: `posts/${filename}`,
      minutes: readMinutes(body),
      ...(fields.image ? { image: fields.image } : {}),
      ...(fields.skills && fields.skills.length
        ? {
            skills: Array.isArray(fields.skills)
              ? fields.skills
              : fields.skills.split(',').map((skill) => skill.trim()).filter(Boolean),
          }
        : {}),
    };
  })
  .filter(Boolean)
  .sort((a, b) => b.date.localeCompare(a.date));

fs.writeFileSync(output, `${JSON.stringify({ posts }, null, 2)}\n`);
console.log(`Indexed ${posts.length} Markdown posts.`);
