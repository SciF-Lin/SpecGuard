// Local web dashboard for SpecGuard. Node core only, binds to 127.0.0.1.

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createReport, TargetError } from '../src/checker.js';
import { makeDemoFixture } from '../src/demo-fixture.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, 'public');
const PORT = Number(process.env.PORT) || 4173;
const ALLOWED_ROOT = path.resolve(process.env.SPECGUARD_ROOT || path.dirname(__dirname));

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

function sendJson(response, status, payload) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  response.end(JSON.stringify(payload));
}

function serveStatic(response, urlPath) {
  const clean = urlPath === '/' ? '/index.html' : urlPath;
  const resolved = path.resolve(PUBLIC_DIR, `.${clean}`);
  if (!resolved.startsWith(PUBLIC_DIR)) {
    response.writeHead(403);
    response.end('Forbidden');
    return;
  }
  if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
    response.writeHead(404);
    response.end('Not found');
    return;
  }
  response.writeHead(200, {
    'Content-Type': MIME[path.extname(resolved)] || 'application/octet-stream',
    'Cache-Control': 'no-store',
  });
  fs.createReadStream(resolved).pipe(response);
}

function handleScan(request, response) {
  let body = '';
  request.on('data', (chunk) => {
    body += chunk;
    if (body.length > 1e6) request.destroy();
  });
  request.on('end', () => {
    try {
      const payload = JSON.parse(body || '{}');
      // Scenario mode matches the hosted Vercel demo: run the real engine on a fixture.
      if (payload.scenario) {
        const root = makeDemoFixture(payload.scenario);
        try {
          const report = createReport(root);
          report.target = `demo://${payload.scenario}`;
          report.scenario = payload.scenario;
          return sendJson(response, 200, report);
        } finally {
          // fixture cleanup handled by process exit in local mode
        }
      }
      const target = payload.path;
      if (!target || typeof target !== 'string') {
        return sendJson(response, 400, { error: 'A "path" or "scenario" is required.' });
      }
      const resolved = path.resolve(ALLOWED_ROOT, target);
      if (resolved !== ALLOWED_ROOT && !resolved.startsWith(`${ALLOWED_ROOT}${path.sep}`)) {
        return sendJson(response, 400, { error: 'Path is outside the allowed root.', allowed_root: ALLOWED_ROOT });
      }
      const report = createReport(resolved);
      return sendJson(response, 200, report);
    } catch (error) {
      if (error instanceof TargetError) return sendJson(response, 400, { error: error.message });
      return sendJson(response, 500, { error: 'Unexpected scan failure.', detail: error.message });
    }
  });
}

const server = http.createServer((request, response) => {
  const url = new URL(request.url, `http://${request.headers.host || '127.0.0.1'}`);
  if (url.pathname === '/api/scan' && request.method === 'POST') return handleScan(request, response);
  if (request.method === 'GET') return serveStatic(response, url.pathname);
  response.writeHead(405);
  response.end('Method not allowed');
});

server.listen(PORT, '127.0.0.1', () => {
  process.stdout.write(`SpecGuard dashboard: http://127.0.0.1:${PORT}\n`);
  process.stdout.write(`Allowed scan root: ${ALLOWED_ROOT}\n`);
});
