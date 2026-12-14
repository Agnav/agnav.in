/*
 * A small markdown renderer for this site's own content.
 *
 * It handles the subset the content folder actually uses: frontmatter,
 * headings, paragraphs, emphasis, links, images, lists, blockquotes,
 * fenced code, horizontal rules and tables. Raw HTML in a source file is
 * escaped rather than passed through, so a markdown file can never inject
 * markup of its own.
 */
(function (global) {
  'use strict';

  var FIELD = /^([a-zA-Z_][\w-]*):\s*(.*)$/;
  var LIST = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;
  var FENCE = /^```([\w-]*)\s*$/;
  var HEADING = /^(#{1,6})\s+(.*)$/;
  var HR = /^\s{0,3}(-{3,}|\*{3,}|_{3,})\s*$/;
  var QUOTE = /^\s{0,3}>/;
  var EXPERIENCE = /^\s{0,3}:::experience\s*$/;
  var ASSET_BASE = '';

  /* Placeholder used to park generated HTML (code spans, links) while the
     rest of the line is still being processed. A control character cannot
     occur in the source files. */
  var MARK = String.fromCharCode(0);

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function slugify(text, used) {
    var base = String(text)
      .toLowerCase()
      .replace(/<[^>]*>/g, '')
      .replace(/[^\w\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-');
    if (!base) base = 'section';
    var slug = base;
    var n = 1;
    while (used[slug]) slug = base + '-' + ++n;
    used[slug] = true;
    return slug;
  }

  /* ------------------------------------------------------------------ */
  /* Frontmatter                                                        */
  /* ------------------------------------------------------------------ */

  function parseFrontmatter(source) {
    var match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(source);
    if (!match) return { fields: {}, body: source };

    var fields = {};
    var listField = '';
    var listGroup = '';
    match[1].split(/\r?\n/).forEach(function (line) {
      var found = FIELD.exec(line.trim());
      if (found) {
        var value = found[2].trim();
        if (!value) {
          fields[found[1]] = [];
          listField = found[1];
          listGroup = '';
          return;
        }
        if (
          value.length > 1 &&
          (value[0] === '"' || value[0] === "'") &&
          value[0] === value[value.length - 1]
        ) {
          value = value.slice(1, -1);
        }
        fields[found[1]] = value;
        listField = '';
        listGroup = '';
        return;
      }

      var item = /^(\s*)-\s+(.*)$/.exec(line);
      if (item && listField && Array.isArray(fields[listField])) {
        var indent = item[1].length;
        var entry = item[2].trim();
        if (
          entry.length > 1 &&
          (entry[0] === '"' || entry[0] === "'") &&
          entry[0] === entry[entry.length - 1]
        ) {
          entry = entry.slice(1, -1);
        }
        if (indent <= 2 && /:$/.test(entry)) {
          listGroup = entry.replace(/:\s*$/, '').trim();
          var group = {};
          group[listGroup] = [];
          fields[listField].push(group);
        } else if (indent > 2 && listGroup) {
          var lastGroup = fields[listField][fields[listField].length - 1];
          if (lastGroup && Array.isArray(lastGroup[listGroup])) {
            lastGroup[listGroup].push(entry);
          }
        } else {
          listGroup = '';
          fields[listField].push(entry);
        }
      } else if (line.trim()) {
        listField = '';
        listGroup = '';
      }
    });

    return { fields: fields, body: source.slice(match[0].length) };
  }

  /* ------------------------------------------------------------------ */
  /* Inline                                                             */
  /* ------------------------------------------------------------------ */

  function inline(raw) {
    var tokens = [];

    function stash(html) {
      tokens.push(html);
      return MARK + (tokens.length - 1) + MARK;
    }

    // Code spans first: their contents must not be interpreted further.
    var text = String(raw).replace(/`([^`]+)`/g, function (_, code) {
      return stash('<code>' + escapeHtml(code) + '</code>');
    });

    text = escapeHtml(text);

    text = text.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, function (_, alt, src) {
      return stash('<img src="' + src + '" alt="' + alt + '">');
    });

    text = text.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (_, label, href) {
      return stash('<a href="' + href + '">' + label + '</a>');
    });

    text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    text = text.replace(/(^|[^*\w])\*([^*\n]+)\*(?![*\w])/g, '$1<em>$2</em>');
    text = text.replace(/~~([^~]+)~~/g, '<del>$1</del>');

    return text.replace(
      new RegExp(MARK + '(\\d+)' + MARK, 'g'),
      function (_, index) {
        return tokens[Number(index)];
      }
    );
  }

  /* ------------------------------------------------------------------ */
  /* Blocks                                                             */
  /* ------------------------------------------------------------------ */

  function isBlockStart(line) {
    return (
      HEADING.test(line) ||
      FENCE.test(line) ||
      HR.test(line) ||
      QUOTE.test(line) ||
      EXPERIENCE.test(line) ||
      LIST.test(line)
    );
  }

  function renderExperience(lines, start) {
    var entries = [];
    var index = start + 1;

    function experienceHref(value) {
      var href = value.trim();
      if (/^\/posts\/[a-z0-9][a-z0-9-]*\/?$/i.test(href)) return '.' + href;
      if (/^posts\/[a-z0-9][a-z0-9-]*\/?$/i.test(href)) return './' + href;
      if (/^https:\/\//i.test(href)) return href;
      return '';
    }

    while (index < lines.length && !/^\s{0,3}:::\s*$/.test(lines[index])) {
      var line = lines[index].trim();
      if (line) {
        var fields = line.split('|').map(function (field) {
          return field.trim();
        });
        if (fields.length >= 3 && fields[0] && fields[1] && fields[2]) {
          var company = fields[0];
          var words = company.split(/\s+/);
          var initials = (words.length === 1
            ? words[0].slice(0, 2)
            : words.slice(0, 2).map(function (word) {
                return word.charAt(0);
              }).join('')
          ).toUpperCase();
          var href = fields.length > 3 ? experienceHref(fields[3]) : '';
          var logo = fields.length > 4 &&
            /^assets\/images\/[a-z0-9_.-]+\.(?:png|jpe?g|webp|svg)$/i.test(fields[4])
            ? fields[4]
            : '';
          var companyMarkup = href
            ? '<a href="' + escapeHtml(href) + '">' + escapeHtml(company) + '</a>'
            : escapeHtml(company);
          entries.push(
            '<article class="experience-item">' +
              '<span class="experience-mark' + (logo ? ' has-logo' : '') + '" aria-hidden="true">' +
                (logo
                  ? '<img class="experience-logo" src="' +
                    escapeHtml((ASSET_BASE ? ASSET_BASE + '/' : '') + logo) +
                    '" alt="">'
                  : escapeHtml(initials)) +
              '</span>' +
              '<div class="experience-details">' +
                '<div class="experience-heading">' +
                  '<p class="experience-company">' + companyMarkup + '</p>' +
                  '<p class="experience-dates">' + escapeHtml(fields[2]) + '</p>' +
                '</div>' +
                '<p class="experience-role">' + escapeHtml(fields[1]) + '</p>' +
              '</div>' +
            '</article>'
          );
        }
      }
      index++;
    }

    if (index < lines.length) index++;
    return {
      html: '<div class="experience-list">' + entries.join('') + '</div>',
      next: index,
    };
  }

  function isTableStart(lines, i) {
    return (
      i + 1 < lines.length &&
      lines[i].indexOf('|') !== -1 &&
      lines[i + 1].indexOf('|') !== -1 &&
      /^\s*\|?\s*:?-{1,}[-:\s|]*$/.test(lines[i + 1])
    );
  }

  function splitRow(row) {
    return row
      .trim()
      .replace(/^\|/, '')
      .replace(/\|$/, '')
      .split('|')
      .map(function (cell) {
        return cell.trim();
      });
  }

  function renderTable(lines, start) {
    var header = splitRow(lines[start]);
    var aligns = splitRow(lines[start + 1]).map(function (cell) {
      if (/^:.*:$/.test(cell)) return 'center';
      if (/:$/.test(cell)) return 'right';
      return 'left';
    });

    var index = start + 2;
    var rows = [];
    while (index < lines.length && lines[index].trim() && lines[index].indexOf('|') !== -1) {
      rows.push(splitRow(lines[index]));
      index++;
    }

    function cells(row, tag) {
      return row
        .map(function (cell, i) {
          var style =
            aligns[i] && aligns[i] !== 'left'
              ? ' style="text-align:' + aligns[i] + '"'
              : '';
          return '<' + tag + style + '>' + inline(cell) + '</' + tag + '>';
        })
        .join('');
    }

    var html = '<table><thead><tr>' + cells(header, 'th') + '</tr></thead><tbody>';
    rows.forEach(function (row) {
      html += '<tr>' + cells(row, 'td') + '</tr>';
    });
    return { html: html + '</tbody></table>', next: index };
  }

  function renderList(lines, start) {
    var first = LIST.exec(lines[start]);
    var indent = first[1].length;
    var ordered = /\d/.test(first[2]);
    var items = [];
    var current = null;
    var index = start;

    while (index < lines.length) {
      var line = lines[index];

      if (!line.trim()) {
        // A blank line only continues the list if what follows is indented.
        var look = index + 1;
        while (look < lines.length && !lines[look].trim()) look++;
        if (look >= lines.length) break;
        var aheadIndent = /^\s*/.exec(lines[look])[0].length;
        var aheadItem = LIST.exec(lines[look]);
        if (aheadIndent <= indent && !aheadItem) break;
        if (aheadIndent <= indent && aheadItem) break;
        if (current) current.push('');
        index = look;
        continue;
      }

      var match = LIST.exec(line);
      if (match && match[1].length <= indent) {
        if (/\d/.test(match[2]) !== ordered) break;
        current = [match[3]];
        items.push(current);
        index++;
        continue;
      }

      if (current) {
        current.push(line.length > indent ? line.slice(indent) : line.trim());
        index++;
        continue;
      }
      break;
    }

    var html = items
      .map(function (raw) {
        var text = raw.join('\n').trim();
        var body;
        if (text.indexOf('\n') === -1) {
          body = inline(text);
        } else if (/\n\s*\n/.test(text)) {
          body = renderBlocks(text, { used: {} });
        } else {
          body = inline(text.replace(/\s*\n\s*/g, ' '));
        }
        return '<li>' + body + '</li>';
      })
      .join('');

    var tag = ordered ? 'ol' : 'ul';
    return { html: '<' + tag + '>' + html + '</' + tag + '>', next: index };
  }

  function renderBlocks(source, context) {
    var ctx = context || { used: {} };
    var lines = String(source).replace(/\r\n/g, '\n').split('\n');
    var out = [];
    var i = 0;

    while (i < lines.length) {
      var line = lines[i];

      if (!line.trim()) {
        i++;
        continue;
      }

      var fence = FENCE.exec(line);
      if (fence) {
        var buffer = [];
        i++;
        while (i < lines.length && !/^```\s*$/.test(lines[i])) {
          buffer.push(lines[i]);
          i++;
        }
        i++;
        var cls = fence[1] ? ' class="language-' + fence[1] + '"' : '';
        out.push(
          '<pre><code' + cls + '>' + escapeHtml(buffer.join('\n')) + '\n</code></pre>'
        );
        continue;
      }

      var heading = HEADING.exec(line);
      if (heading) {
        var level = heading[1].length;
        var label = heading[2].trim();
        out.push(
          '<h' + level + ' id="' + slugify(label, ctx.used) + '">' +
            inline(label) +
            '</h' + level + '>'
        );
        i++;
        continue;
      }

      if (HR.test(line)) {
        out.push('<hr>');
        i++;
        continue;
      }

      if (EXPERIENCE.test(line)) {
        var experience = renderExperience(lines, i);
        out.push(experience.html);
        i = experience.next;
        continue;
      }

      if (QUOTE.test(line)) {
        var quoted = [];
        while (i < lines.length && QUOTE.test(lines[i])) {
          quoted.push(lines[i].replace(/^\s{0,3}>\s?/, ''));
          i++;
        }
        out.push('<blockquote>' + renderBlocks(quoted.join('\n'), ctx) + '</blockquote>');
        continue;
      }

      if (isTableStart(lines, i)) {
        var table = renderTable(lines, i);
        out.push(table.html);
        i = table.next;
        continue;
      }

      if (LIST.test(line)) {
        var list = renderList(lines, i);
        out.push(list.html);
        i = list.next;
        continue;
      }

      // Paragraph: gather until a blank line or the start of the next block.
      var paragraph = [];
      while (
        i < lines.length &&
        lines[i].trim() &&
        !isBlockStart(lines[i]) &&
        !isTableStart(lines, i)
      ) {
        paragraph.push(lines[i].trim());
        i++;
      }
      out.push('<p>' + inline(paragraph.join(' ')) + '</p>');
    }

    return out.join('');
  }

  /* ------------------------------------------------------------------ */
  /* Public API                                                         */
  /* ------------------------------------------------------------------ */

  global.Markdown = {
    setAssetBase: function (base) {
      ASSET_BASE = String(base || '').replace(/\/+$/, '');
    },
    parseFrontmatter: parseFrontmatter,
    render: function (source) {
      return renderBlocks(parseFrontmatter(source).body, { used: {} });
    },
    escapeHtml: escapeHtml,
    slugify: function (text) {
      return slugify(text, {});
    },
  };
})(window);
