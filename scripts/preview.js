#!/usr/bin/env node

/**
 * Local-only preview server. GitHub Pages remains a static deployment.
 *
 * Usage: node scripts/preview.js [port]
 */
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const port = Number(process.argv[2] || process.env.PORT || 4173);

// Make newly added Markdown posts appear in the local preview immediately.
execFileSync(process.execPath, [path.join(__dirname, 'build-index.js')], {
  cwd: root,
  stdio: 'inherit',
});

const mimeTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};

const server = http.createServer((request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' });
    response.end('Method not allowed');
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
  } catch {
    response.writeHead(400);
    response.end('Bad request');
    return;
  }

  let filename = path.resolve(root, `.${pathname}`);
  if (filename !== root && !filename.startsWith(root + path.sep)) {
    response.writeHead(403);
    response.end('Forbidden');
    return;
  }

  // Refresh post metadata as Markdown changes during a local preview.
  if (pathname === '/content/index.json') {
    try {
      execFileSync(process.execPath, [path.join(__dirname, 'build-index.js')], {
        cwd: root,
        stdio: 'ignore',
      });
    } catch (error) {
      console.error('Could not rebuild the Markdown index:', error.message);
      response.writeHead(500);
      response.end('Could not build the content index');
      return;
    }
  }

  // The client router renders extensionless routes from the app shell.
  if (!path.extname(filename)) {
    filename = path.join(root, 'index.html');
  } else if (!fs.existsSync(filename)) {
    response.writeHead(404);
    response.end('Not found');
    return;
  }

  fs.readFile(filename, (error, content) => {
    if (error) {
      response.writeHead(error.code === 'ENOENT' ? 404 : 500);
      response.end(error.code === 'ENOENT' ? 'Not found' : 'Unable to read file');
      return;
    }

    response.writeHead(200, {
      'Content-Type': mimeTypes[path.extname(filename)] || 'application/octet-stream',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    response.end(request.method === 'HEAD' ? undefined : content);
  });
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Local preview: http://localhost:${port}`);
  console.log('Press Ctrl+C to stop.');
});
