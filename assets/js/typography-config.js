/*
 * Site-wide type system. Components consume these values through CSS custom
 * properties; the typography page reads the same object for its specimens.
 */
(function (global) {
  'use strict';

  var roles = {
    brand: {
      family: "'Source Sans 3', system-ui, sans-serif",
      label: 'Source Sans 3',
      size: '16px',
      weight: 400,
      lineHeight: 'normal',
      letterSpacing: 'normal',
      style: 'normal',
    },
    nav: {
      family: "'Source Sans 3', system-ui, sans-serif",
      label: 'Source Sans 3',
      size: '13.5px',
      weight: 400,
      lineHeight: 'normal',
      letterSpacing: 'normal',
      style: 'normal',
    },
    title: {
      family: "'Lora', Georgia, serif",
      label: 'Lora',
      size: '32px',
      weight: 400,
      lineHeight: '38.4px',
      letterSpacing: '-0.48px',
      style: 'normal',
    },
    subtitle: {
      family: "'Newsreader', Georgia, serif",
      label: 'Newsreader',
      size: '17px',
      weight: 400,
      lineHeight: '26.35px',
      letterSpacing: 'normal',
      style: 'normal',
    },
    section: {
      family: "'Newsreader', Georgia, serif",
      label: 'Newsreader',
      size: '24px',
      weight: 500,
      lineHeight: '31.2px',
      letterSpacing: '-0.12px',
      style: 'normal',
    },
    subsection: {
      family: "'Newsreader', Georgia, serif",
      label: 'Newsreader',
      size: '20px',
      weight: 500,
      lineHeight: '28px',
      letterSpacing: 'normal',
      style: 'normal',
    },
    body: {
      family: "'Source Sans 3', system-ui, sans-serif",
      label: 'Source Sans 3',
      size: '16px',
      weight: 400,
      lineHeight: '27.2px',
      letterSpacing: 'normal',
      style: 'normal',
    },
    metadata: {
      family: "'Source Sans 3', system-ui, sans-serif",
      label: 'Source Sans 3',
      size: '12px',
      weight: 400,
      lineHeight: 'normal',
      letterSpacing: 'normal',
      style: 'normal',
    },
    contents: {
      family: "'Source Sans 3', system-ui, sans-serif",
      label: 'Source Sans 3',
      size: '13px',
      weight: 400,
      lineHeight: 'normal',
      letterSpacing: 'normal',
      style: 'normal',
    },
    code: {
      family: "'IBM Plex Mono', ui-monospace, monospace",
      label: 'IBM Plex Mono',
      size: '13px',
      weight: 400,
      lineHeight: 'normal',
      letterSpacing: 'normal',
      style: 'normal',
    },
  };

  Object.keys(roles).forEach(function (roleName) {
    var role = roles[roleName];
    var prefix = '--type-' + roleName + '-';
    global.document.documentElement.style.setProperty(prefix + 'family', role.family);
    global.document.documentElement.style.setProperty(prefix + 'size', role.size);
    global.document.documentElement.style.setProperty(prefix + 'weight', role.weight);
    global.document.documentElement.style.setProperty(prefix + 'line-height', role.lineHeight);
    global.document.documentElement.style.setProperty(prefix + 'letter-spacing', role.letterSpacing);
    global.document.documentElement.style.setProperty(prefix + 'style', role.style);
  });

  global.SiteTypography = {
    roles: roles,
    specification: function (name) {
      var role = roles[name];
      if (!role) return '';
      return [
        role.label,
        role.size,
        role.weight,
        role.lineHeight,
        role.letterSpacing + ' spacing',
      ].join(' · ');
    },
  };
})(window);
