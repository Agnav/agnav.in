/*
 * Router and views.
 *
 * Markdown is parsed in the browser. Static hosting loads the content files
 * directly; file:// mode uses the browser's directory picker, since browsers
 * do not allow JavaScript to enumerate a local folder without permission.
 */
(function () {
  'use strict';

  var API = window.Markdown;
  var view = document.getElementById('view');
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('[data-nav]'));

  var DEFAULT_HEADING = 'Notes on building systems that stay up.';
  var DEFAULT_SUBTEXT = 'Backend engineering, written down as I learn it.';
  var WPM = 220;

  /* Base path, read from this script's own URL: '' at the domain root,
     '/repo' when hosted under a subdirectory. */
  var BASE = (function () {
    if (location.protocol === 'file:') return '';
    var script = document.currentScript;
    if (!script || !script.src) return '';
    return new URL(script.src).pathname.replace(/\/assets\/js\/app\.js$/, '');
  })();

  var FILE = location.protocol === 'file:';
  var firstRender = true;
  var token = 0;
  var teardown = [];

  function url(path) {
    return FILE ? '#' + path : BASE + path;
  }

  function resolveAssetPaths(html) {
    if (FILE) return html;
    return html.replace(
      /\b(src=["'])\/?assets\//g,
      function (_, prefix) {
        return prefix + BASE + '/assets/';
      }
    );
  }

  function routeOf() {
    if (FILE) {
      /* Hashes that don't look like a route (the skip link, for instance)
         must not be mistaken for one. */
      var hash = location.hash.replace(/^#/, '');
      return hash.charAt(0) === '/' ? hash : '/';
    }
    var path = decodeURIComponent(location.pathname);
    var route = path.indexOf(BASE) === 0 ? path.slice(BASE.length) : path;
    return route === '' || route === '/index.html' ? '/' : route;
  }

  function go(route) {
    if (FILE) {
      /* hashchange renders. */
      location.hash = route;
    } else {
      /* pushState does not fire popstate, so render here. */
      history.pushState(null, '', url(route));
      render();
    }
  }

  function reducedMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  /* ------------------------------------------------------------------ */
  /* Text helpers                                                       */
  /* ------------------------------------------------------------------ */

  function esc(text) {
    return API.escapeHtml(text);
  }

  function contentImage(path) {
    var image = String(path || '').replace(/^\/+/, '');
    if (!/^assets\/images\/[a-z0-9_.-]+\.(?:png|jpe?g|webp|svg)$/i.test(image)) {
      return '';
    }
    return url('/' + image);
  }

  function skillList(value) {
    var items = Array.isArray(value) ? value : String(value || '').split(',');
    var groups = [];
    var flatSkills = [];
    items.forEach(function (item) {
      if (item && typeof item === 'object' && !Array.isArray(item)) {
        Object.keys(item).forEach(function (label) {
          var skills = Array.isArray(item[label]) ? item[label] : [item[label]];
          groups.push({
            label: String(label).trim(),
            skills: skills.map(String).map(function (skill) {
              return skill.trim();
            }).filter(Boolean),
          });
        });
      } else {
        var skill = String(item).trim();
        if (skill) flatSkills.push(skill);
      }
    });
    if (flatSkills.length) groups.unshift({ label: '', skills: flatSkills });
    return groups.filter(function (group) {
      return group.skills.length > 0;
    });
  }

  function fmtDate(iso) {
    if (!iso) return '';
    var date = new Date(iso.length === 10 ? iso + 'T00:00:00' : iso);
    if (isNaN(date)) return iso;
    return date.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }

  function minutesOf(body) {
    var plain = String(body)
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/[#>*_`|[\]()-]/g, ' ');
    var words = plain.split(/\s+/).filter(function (w) {
      return /\w/.test(w);
    }).length;
    return Math.max(1, Math.round(words / WPM));
  }

  /* ------------------------------------------------------------------ */
  /* Loading                                                            */
  /* ------------------------------------------------------------------ */

  function loadText(path) {
    return fetch(url(path), { cache: 'no-store' }).then(function (res) {
      if (!res.ok) {
        var failure = new Error(res.status + ' ' + path);
        failure.status = res.status;
        failure.path = path;
        throw failure;
      }
      return res.text();
    });
  }

  function loadJson(path) {
    return loadText(path).then(JSON.parse);
  }

  function loadManifest() {
    return loadJson('/content/index.json');
  }

  /* ------------------------------------------------------------------ */
  /* Views                                                              */
  /* ------------------------------------------------------------------ */

  function entryHtml(post) {
    var route = '/posts/' + post.slug;
    var imageUrl = contentImage(post.image);
    return (
      '<li class="entry">' +
      '<a class="entry-link" href="' + url(route) + '">' +
      '<span class="entry-meta">' +
      '<span>' + esc(fmtDate(post.date)) + '</span>' +
      '<span>' + esc(post.minutes + ' min') + '</span>' +
      '</span>' +
      '<span class="entry-body">' +
      '<span class="entry-title">' + esc(post.title) + '</span>' +
      (post.description
        ? '<span class="entry-desc">' + esc(post.description) + '</span>'
        : '') +
      '</span>' +
      (imageUrl
        ? '<img class="entry-thumb" src="' +
          esc(imageUrl) +
          '" alt="' + esc(post.title) + '">'
        : '<span class="entry-thumb entry-thumb-empty" aria-hidden="true"></span>') +
      '</a>' +
      '</li>'
    );
  }

  function homeView(manifest, fields) {
    var posts = manifest && manifest.posts ? manifest.posts : [];
    var heading = fields.heading || DEFAULT_HEADING;
    var subtext = fields.subtext || DEFAULT_SUBTEXT;

    var html =
      '<div class="layout hero">' +
      '<h1 class="hero-title">' + esc(heading) + '</h1>' +
      '<p class="hero-sub">' + esc(subtext) + '</p>' +
      '</div>';

    if (!posts.length) {
      return (
        html +
        '<div class="layout"><div class="state">' +
        '<p>Nothing published yet.</p>' +
        '<p>Drop a markdown file into <code>content/posts/</code> — frontmatter with ' +
        '<code>title</code>, <code>description</code> and <code>date</code> is all it needs.</p>' +
        '</div></div>'
      );
    }

    return (
      html + '<div class="layout"><ul class="entries">' +
      posts.map(entryHtml).join('') +
      '</ul></div>'
    );
  }

  function articleView(opts) {
    var coverImage = contentImage(opts.image);
    var meta = opts.meta
      .filter(Boolean)
      .map(function (item) {
        return '<span>' + esc(item) + '</span>';
      })
      .join('');

    return (
      '<article class="layout article">' +
      '<div class="rail"><div class="rail-inner">' +
      '<div class="rail-meta">' +
      meta +
      (opts.file ? '<span class="rail-file">' + esc(opts.file) + '</span>' : '') +
      '</div>' +
      '<button type="button" class="source-toggle" aria-pressed="false">source</button>' +
      '<nav class="outline" aria-label="On this page" hidden></nav>' +
      '</div></div>' +
      '<h1 class="article-title">' + esc(opts.title) + '</h1>' +
      (opts.subtitle
        ? '<p class="article-subtitle">' + esc(opts.subtitle) + '</p>'
        : '') +
      (coverImage
        ? '<figure class="article-cover"><img src="' +
          esc(coverImage) +
          '" alt="' + esc(opts.title) + '"></figure>'
        : '') +
      '<div class="prose">' + opts.html + '</div>' +
      (opts.skills && opts.skills.length
        ? '<section class="article-skills' +
          (opts.skillsTable ? ' article-skills-table' : '') +
          '" aria-labelledby="article-skills-title">' +
          '<h2 id="article-skills-title">Skills</h2>' +
          (opts.skillsTable
            ? '<table><thead><tr><th scope="col">Area</th><th scope="col">Skills</th></tr></thead><tbody>' +
              opts.skills.map(function (group) {
                return (
                  '<tr><th scope="row">' + esc(group.label || 'Other') +
                  '</th><td><ul class="skill-badges">' +
                  group.skills.map(function (skill) {
                    return '<li>' + esc(skill) + '</li>';
                  }).join('') +
                  '</ul></td></tr>'
                );
              }).join('') +
              '</tbody></table>'
            : opts.skills.map(function (group) {
                return (
                  '<div class="skill-group">' +
                  (group.label ? '<h3>' + esc(group.label) + '</h3>' : '') +
                  '<ul class="skill-badges">' +
                  group.skills.map(function (skill) {
                    return '<li>' + esc(skill) + '</li>';
                  }).join('') +
                  '</ul>' +
                  '</div>'
                );
              }).join('')) +
          '</section>'
        : '') +
      '<pre class="source-view" hidden></pre>' +
      '</article>'
    );
  }

  function typographyView() {
    var samples = [
      {
        name: 'Display title',
        spec: 'Lora · 42px · 400',
        className: 'type-display',
        sample: 'A considered title',
      },
      {
        name: 'Subtitle',
        spec: 'Newsreader Italic · 20px · 500',
        className: 'type-subtitle',
        sample: 'A softer line of supporting text',
      },
      {
        name: 'Section heading',
        spec: 'Newsreader · 25px · 500',
        className: 'type-section',
        sample: 'A section heading',
      },
      {
        name: 'Subsection heading',
        spec: 'Newsreader · 19px · 500',
        className: 'type-subsection',
        sample: 'A subsection heading',
      },
      {
        name: 'Body text',
        spec: 'Source Sans 3 · 16px · 400',
        className: 'type-body',
        sample: 'Readable text for paragraphs, descriptions, and longer notes.',
      },
      {
        name: 'Metadata',
        spec: 'Source Sans 3 · 12px · 400',
        className: 'type-meta',
        sample: '14 Dec 2026  /  4 min read',
      },
      {
        name: 'Contents',
        spec: 'Source Sans 3 · 13px · 400',
        className: 'type-toc',
        sample: 'A link in the page contents',
      },
      {
        name: 'Code',
        spec: 'IBM Plex Mono · 13px · 400',
        className: 'type-code',
        sample: 'const steady = true;',
      },
    ];

    return (
      '<div class="layout type-page">' +
      '<h1 class="article-title">Type hierarchy</h1>' +
      '<p class="article-subtitle">The typefaces, sizes, and weights used across this site.</p>' +
      '<div class="type-specimens">' +
      samples.map(function (item) {
        return (
          '<section class="type-sample">' +
          '<div class="' + item.className + '">' + esc(item.sample) + '</div>' +
          '<p class="type-spec">' + esc(item.name) + '<br>' + esc(item.spec) + '</p>' +
          '</section>'
        );
      }).join('') +
      '</div>' +
      '</div>'
    );
  }

  function stateView(title, lines) {
    var body = lines
      .map(function (line) {
        return '<p>' + line + '</p>';
      })
      .join('');
    return (
      '<div class="layout">' +
      '<div class="state">' +
      '<p class="state-title">' + esc(title) + '</p>' +
      body +
      '</div>' +
      '</div>'
    );
  }

  function localFileView() {
    return stateView('Open the published site', [
      'Browsers block local Markdown fetches from <code>file://</code>. Open the ' +
        'GitHub Pages URL to read the site; no folder selection or local server is needed.',
    ]);
  }

  function missingView(route) {
    return stateView('That page isn’t here', [
      'No route matches <code>' + esc(route) + '</code>.',
      '<a href="' + url('/') + '">Back to the index</a>',
    ]);
  }

  function errorView(route, err) {
    var status = err && err.status;
    var path = (err && err.path) || String((err && err.message) || err);

    if (err && err.reason === 'no-post') {
      var match = /^\/posts\/([^/]+)\/?$/.exec(route);
      var slug = match ? decodeURIComponent(match[1]) : route;
      return stateView('That post isn’t here', [
        'The index has no entry for <code>' + esc(slug) + '</code>.',
        'Posts live at <code>content/posts/&lt;date&gt;-&lt;slug&gt;.md</code>. ' +
          'Make sure the file is included in <code>content/index.json</code> ' +
          'when using a static host.',
        '<a href="' + url('/') + '">Back to the index</a>',
      ]);
    }

    if (status) {
      return stateView('This page couldn’t be loaded', [
        'The host answered ' + esc(status) + ' for <code>' + esc(path) + '</code>.',
        'Check that the markdown file is present and reachable at that path.',
        '<a href="' + url('/') + '">Back to the index</a>',
      ]);
    }

    return stateView('This page couldn’t be loaded', [
      'Reading <code>' + esc(path) + '</code> failed.',
        'Check that the content file is available, then reload.',
      '<a href="' + url('/') + '">Back to the index</a>',
    ]);
  }

  function loadingView() {
    return (
      '<div class="layout"><div class="state"><p>Loading…</p></div></div>'
    );
  }

  /* ------------------------------------------------------------------ */
  /* Page builders                                                      */
  /* ------------------------------------------------------------------ */

  function buildWriting() {
    return Promise.all([
      loadManifest(),
      loadText('/content/home.md').catch(function () {
        return '';
      }),
    ]).then(function (results) {
      var fields = API.parseFrontmatter(results[1]).fields;
      return {
        html: homeView(results[0], fields),
        title: 'agnav — backend engineer',
        nav: 'writing',
      };
    });
  }

  function buildAbout() {
    return loadText('/content/about.md').then(function (raw) {
      var parsed = API.parseFrontmatter(raw);
      return {
        html: articleView({
          title: parsed.fields.title || 'About',
          subtitle: parsed.fields.description || '',
          meta: [minutesOf(parsed.body) + ' min'],
          file: 'about.md',
          html: resolveAssetPaths(API.render(raw)),
          skills: skillList(parsed.fields.skills),
          skillsTable: true,
        }),
        title: (parsed.fields.title || 'About') + ' — agnav',
        nav: 'about',
        source: raw,
      };
    });
  }

  function buildPost(slug) {
    if (!/^[a-z0-9][a-z0-9-]*$/i.test(slug)) {
      var bad = new Error('404');
      bad.reason = 'no-post';
      return Promise.reject(bad);
    }

    /* Generated during the GitHub Pages deployment from the Markdown files. */
    return loadManifest().then(function (manifest) {
      var posts = manifest.posts || [];
      var entry = null;
      for (var i = 0; i < posts.length; i++) {
        if (posts[i].slug === slug) entry = posts[i];
      }

      if (!entry) {
        var missing = new Error('404');
        missing.reason = 'no-post';
        throw missing;
      }

      return loadText('/content/' + entry.file).then(function (raw) {
        var parsed = API.parseFrontmatter(raw);
        var title = parsed.fields.title || entry.title || slug;

        return {
          html: articleView({
            title: title,
          subtitle: entry.description || '',
            image: entry.image || parsed.fields.image || '',
            skills: skillList(entry.skills || parsed.fields.skills),
          meta: [fmtDate(entry.date), entry.minutes + ' min'],
            file: entry.file.split('/').pop(),
            html: API.render(raw),
          }),
          title: title + ' — agnav',
          nav: 'writing',
          source: raw,
        };
      });
    });
  }

  function build(route) {
    if (route === '/' || route === '') return buildAbout();
    if (route === '/writing' || route === '/writing/') return buildWriting();
    if (route === '/typography' || route === '/typography/') {
      return Promise.resolve({
        html: typographyView(),
        title: 'Type hierarchy — agnav',
        nav: 'typography',
      });
    }

    var match = /^\/posts\/([^/]+)\/?$/.exec(route);
    if (match) return buildPost(decodeURIComponent(match[1]));

    return Promise.reject(new Error('404 ' + route));
  }

  /* ------------------------------------------------------------------ */
  /* Rendering                                                          */
  /* ------------------------------------------------------------------ */

  function parseRoute(route) {
    if (route === '/' || route === '') return 'about';
    if (/^\/writing\/?$/.test(route)) return 'writing';
    if (/^\/typography\/?$/.test(route)) return 'typography';
    if (/^\/posts\/[^/]+\/?$/.test(route)) return 'post';
    return 'none';
  }

  function setActive(name) {
    navLinks.forEach(function (link) {
      if (link.getAttribute('data-nav') === name) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  function setView(html) {
    view.classList.remove('view');
    view.innerHTML = html;
    void view.offsetWidth; /* restart the entrance fade */
    view.classList.add('view');
  }

  function runTeardown() {
    teardown.forEach(function (fn) {
      fn();
    });
    teardown = [];
  }

  function render() {
    var route = routeOf();
    var kind = parseRoute(route);
    var mine = ++token;

    runTeardown();
    setActive(kind === 'post' ? 'writing' : kind);

    if (FILE) {
      document.title = 'agnav — backend engineer';
      setView(localFileView());
      return;
    }

    if (kind === 'none') {
      document.title = 'Not found — agnav';
      setView(missingView(route));
      if (!firstRender) window.scrollTo(0, 0);
      firstRender = false;
      return;
    }

    /* Only show "Loading…" if the content takes a moment: a flash of it on
       a local server would be noise. */
    var shown = false;
    var timer = setTimeout(function () {
      if (mine !== token || shown) return;
      shown = true;
      setView(loadingView());
    }, 150);

    build(route)
      .then(function (page) {
        if (mine !== token) return;
        clearTimeout(timer);
        shown = true;
        document.title = page.title;
        setView(page.html);

        if (page.source) wireArticle(page.source);

        var hash = location.hash.replace(/^#/, '');
        if (hash && document.getElementById(hash)) {
          document.getElementById(hash).scrollIntoView({ block: 'start' });
        } else {
          window.scrollTo(0, 0);
        }

        if (!firstRender) view.focus({ preventScroll: true });
        firstRender = false;
      })
      .catch(function (err) {
        if (mine !== token) return;
        clearTimeout(timer);
        document.title = 'Not found — agnav';
        setView(errorView(route, err));
        window.scrollTo(0, 0);
        firstRender = false;
      });
  }

  /* ------------------------------------------------------------------ */
  /* Article behaviour: outline, scroll spy, source toggle              */
  /* ------------------------------------------------------------------ */

  function wireArticle(source) {
    var prose = view.querySelector('.prose');
    var sourceView = view.querySelector('.source-view');
    var toggle = view.querySelector('.source-toggle');
    var outline = view.querySelector('.outline');
    if (!prose || !sourceView || !toggle || !outline) return;

    sourceView.textContent = source;

    toggle.addEventListener('click', function () {
      var showing = toggle.getAttribute('aria-pressed') === 'true';
      var next = !showing;
      toggle.setAttribute('aria-pressed', String(next));
      toggle.textContent = next ? 'rendered' : 'source';
      prose.hidden = next;
      sourceView.hidden = !next;
    });

    var heads = Array.prototype.slice.call(prose.querySelectorAll('h2, h3'));
    if (heads.length < 2) return;

    outline.innerHTML =
      '<ol>' +
      heads
        .map(function (head) {
          return (
            '<li class="depth-' + head.tagName.toLowerCase() + '">' +
            '<a href="#' + head.id + '">' + esc(head.textContent) + '</a>' +
            '</li>'
          );
        })
        .join('') +
      '</ol>';
    outline.hidden = false;

    var links = Array.prototype.slice.call(outline.querySelectorAll('a'));

    function markActive() {
      var active = 0;
      for (var i = 0; i < heads.length; i++) {
        if (heads[i].getBoundingClientRect().top <= 140) active = i;
        else break;
      }
      links.forEach(function (link, i) {
        link.classList.toggle('is-active', i === active);
      });
    }

    var queued = false;
    function onScroll() {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () {
        queued = false;
        markActive();
      });
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    teardown.push(function () {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    });

    outline.addEventListener('click', function (event) {
      var link = event.target.closest('a');
      if (!link) return;
      event.preventDefault();
      var target = document.getElementById(link.getAttribute('href').slice(1));
      if (!target) return;
      target.scrollIntoView({
        behavior: reducedMotion() ? 'auto' : 'smooth',
        block: 'start',
      });
      if (!FILE) {
        history.replaceState(null, '', url(routeOf()) + '#' + target.id);
      }
      markActive();
    });

    markActive();
  }

  /* ------------------------------------------------------------------ */
  /* Navigation                                                         */
  /* ------------------------------------------------------------------ */

  document.addEventListener('click', function (event) {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    var link = event.target.closest ? event.target.closest('a') : null;
    if (!link || link.target === '_blank') return;

    /* The skip link should move focus, not change the route. */
    if (link.classList.contains('skip')) {
      event.preventDefault();
      view.focus({ preventScroll: true });
      return;
    }

    var href = link.getAttribute('href');
    if (!href || href.charAt(0) === '#') return;
    if (link.origin !== location.origin) return;

    var path = link.pathname;
    if (BASE && path.indexOf(BASE) !== 0) return;
    if (/\.[a-z0-9]+$/i.test(path)) return; /* real files stay normal links */

    event.preventDefault();
    go(path.slice(BASE.length) || '/');
  });

  window.addEventListener('popstate', render);
  if (FILE) window.addEventListener('hashchange', render);

  var year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());

  render();
})();
