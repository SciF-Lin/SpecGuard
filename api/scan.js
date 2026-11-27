// Vercel Serverless Function — runs the REAL SpecGuard rule engine in the cloud.
// A serverless sandbox cannot scan arbitrary local paths, so this endpoint
// materialises two deterministic fixtures and scans them with createReport.
// This is the exact same code path as the CLI, so the report is genuine.

import { createReport } from '../src/checker.js';
import { makeDemoFixture, removeDemoFixture } from '../src/demo-fixture.js';

export default async function handler(request, response) {
  response.setHeader('Access-Control-Allow-Origin', '*');
  response.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  response.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  response.setHeader('Cache-Control', 'no-store');

  if (request.method === 'OPTIONS') {
    response.status(204).end();
    return;
  }
  if (request.method !== 'POST') {
    response.status(405).json({ error: 'Use POST.' });
    return;
  }

  let root;
  try {
    let body = {};
    if (typeof request.body === 'string') body = JSON.parse(request.body || '{}');
    else if (request.body && typeof request.body === 'object') body = request.body;

    const scenario = body.scenario === 'redline' ? 'redline' : 'compliant';
    root = makeDemoFixture(scenario);
    const report = createReport(root);
    report.target = `demo://${scenario}`;
    report.scenario = scenario;
    response.status(200).json(report);
  } catch (error) {
    response.status(500).json({ error: 'Scan failed.', detail: error.message });
  } finally {
    if (root) removeDemoFixture(root);
  }
}
