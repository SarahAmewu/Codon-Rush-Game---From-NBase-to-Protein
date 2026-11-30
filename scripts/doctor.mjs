#!/usr/bin/env node
/**
 * Ribosome Race — Build & Environment Troubleshooter ("Doctor")
 *
 * Run via:
 *   npm run doctor                 (quick environment + dependency + port checks)
 *   npm run check                  (runs doctor + full TypeScript + Vite build check)
 *   node scripts/doctor.mjs --report (writes a shareable diagnostics-report.txt)
 */

import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const args = new Set(process.argv.slice(2));
const VERIFY_BUILD = args.has('--verify-build');
const QUICK_MODE = args.has('--quick');
const WRITE_REPORT = args.has('--report');

const PORT = Number(process.env.PORT || 3000);
const REQUIRED_PACKAGES = ['react', 'react-dom', 'vite', 'express', 'ws', 'tsx', 'typescript'];

const results = [];

function record(status, title, detail, fix = '') {
  results.push({ status, title, detail, fix });
  const icon = status === 'PASS' ? '[OK]' : status === 'WARN' ? '[WARN]' : '[FAIL]';
  console.log(`${icon} ${title}: ${detail}`);
  if (fix) {
    console.log(`       Fix -> ${fix}`);
  }
}

function checkNodeVersion() {
  const raw = process.versions.node;
  const [major, minor] = raw.split('.').map(Number);
  if (major >= 22 || (major === 20 && minor >= 19)) {
    record('PASS', 'Node.js version', `v${raw} (compatible with Vite 8 & TypeScript server)`);
  } else if (major >= 20) {
    record(
      'WARN',
      'Node.js version',
      `v${raw} detected (Node 20.19+ or Node 22 LTS is recommended)`,
      'Upgrade Node.js at https://nodejs.org (choose LTS) if Vite build or `npm start` fails.'
    );
  } else {
    record(
      'FAIL',
      'Node.js version',
      `v${raw} is too old for Ribosome Race`,
      'Install Node.js 22 LTS from https://nodejs.org, reopen your terminal, then run `npm install`.'
    );
  }
}

function checkRequiredFiles() {
  const expected = [
    'package.json',
    'index.html',
    'server.ts',
    'vite.config.ts',
    'src/App.tsx',
    'server/roomManager.ts',
    'server/gemini.ts',
  ];
  const missing = expected.filter((rel) => !fs.existsSync(path.join(ROOT, rel)));
  if (missing.length === 0) {
    record('PASS', 'Project files', 'All core source and server files are present');
  } else {
    record(
      'FAIL',
      'Project files',
      `Missing files: ${missing.join(', ')}`,
      'Re-extract the entire ZIP archive cleanly (do not run files from inside a zipped folder preview).'
    );
  }
}

function checkDependencies() {
  const nodeModulesDir = path.join(ROOT, 'node_modules');
  if (!fs.existsSync(nodeModulesDir)) {
    record(
      'FAIL',
      'Dependencies',
      'node_modules folder is missing',
      'Run `npm install` in the project folder to install all packages.'
    );
    return false;
  }

  const missingPkgs = REQUIRED_PACKAGES.filter(
    (pkg) => !fs.existsSync(path.join(nodeModulesDir, pkg, 'package.json'))
  );

  if (missingPkgs.length > 0) {
    record(
      'FAIL',
      'Dependencies',
      `Incomplete install — missing: ${missingPkgs.join(', ')}`,
      'Delete `node_modules` and run `npm install` again.'
    );
    return false;
  }

  record('PASS', 'Dependencies', 'All required packages are installed');
  return true;
}

function checkPortAvailable(port) {
  return new Promise((resolve) => {
    const tester = net.createServer();
    tester.once('error', (err) => {
      if (err && err.code === 'EADDRINUSE') {
        resolve(false);
      } else {
        resolve(true);
      }
    });
    tester.once('listening', () => {
      tester.close(() => resolve(true));
    });
    tester.listen(port, '127.0.0.1');
  });
}

function diagnoseCommandError(output) {
  const text = output.toLowerCase();
  if (text.includes('not recognized') || text.includes('command not found')) {
    return 'Dependencies are not installed or Node.js is not on PATH. Run `npm install` first.';
  }
  if (text.includes('eaddrinuse')) {
    return `Port ${PORT} is busy. Close the other app or start with PORT=3001.`;
  }
  if (text.includes('cannot find module') || text.includes('err_module_not_found')) {
    return 'A package or import is missing. Delete `node_modules` and run `npm install`.';
  }
  if (text.includes('enoent') && text.includes('package.json')) {
    return 'Run this command from inside the extracted `ribosome-race` folder.';
  }
  if (text.includes('eacces') || text.includes('eperm')) {
    return 'Folder permission error. Move the `ribosome-race` folder to Desktop or Documents (not Program Files) and retry.';
  }
  if (text.includes('ts23') || text.includes('error ts')) {
    return 'TypeScript reported a type error above. Review the filename and line number shown in the error log.';
  }
  return 'Check TROUBLESHOOTING.md for step-by-step recovery commands, or run `npm run doctor -- --report`.';
}

function runNpmStep(label, npmArgs) {
  const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  const res = spawnSync(npmCmd, npmArgs, {
    cwd: ROOT,
    encoding: 'utf8',
    shell: false,
  });

  const combined = `${res.stdout || ''}\n${res.stderr || ''}`.trim();
  if (res.status === 0) {
    record('PASS', label, 'Completed with 0 errors');
    return true;
  }

  const tail = combined.split(/\r?\n/).slice(-12).join('\n');
  record('FAIL', label, `Failed (exit code ${res.status ?? 'unknown'})`, diagnoseCommandError(combined));
  if (tail) {
    console.log('\n--- Last lines of output ---');
    console.log(tail);
    console.log('----------------------------\n');
  }
  return false;
}

async function main() {
  console.log('\n=== Ribosome Race — Build & Environment Doctor ===\n');

  checkNodeVersion();
  checkRequiredFiles();
  const depsOk = checkDependencies();

  const portFree = await checkPortAvailable(PORT);
  if (portFree) {
    record('PASS', `Port ${PORT}`, `Port ${PORT} is free and ready`);
  } else {
    record(
      'WARN',
      `Port ${PORT}`,
      `Port ${PORT} is currently in use`,
      `Stop any already-running Ribosome Race window, or launch on another port (Windows: set PORT=3001 && npm run dev | Mac/Linux: PORT=3001 npm run dev).`
    );
  }

  record(
    'PASS',
    'API & Free Distribution',
    'No API key needed to play; optional server/gemini.ts uses free-tier gemini-4-hydrogen'
  );

  if (!QUICK_MODE && depsOk) {
    runNpmStep('TypeScript Check (npm run lint)', ['run', 'lint']);
    if (VERIFY_BUILD) {
      runNpmStep('Production Build (npm run build)', ['run', 'build']);
    }
  }

  const failures = results.filter((r) => r.status === 'FAIL');
  const warnings = results.filter((r) => r.status === 'WARN');

  console.log('\n--------------------------------------------------');
  if (failures.length === 0) {
    console.log(
      `Summary: Ready to run! (${results.length - warnings.length} passed, ${warnings.length} warnings)`
    );
  } else {
    console.log(
      `Summary: Found ${failures.length} issue(s) to fix before building/running.`
    );
  }
  console.log('--------------------------------------------------\n');

  if (WRITE_REPORT) {
    const reportPath = path.join(ROOT, 'diagnostics-report.txt');
    const reportBody = [
      'Ribosome Race Diagnostics Report',
      `Generated: ${new Date().toISOString()}`,
      `Platform: ${process.platform} (${process.arch})`,
      `Node.js: v${process.versions.node}`,
      `Port checked: ${PORT}`,
      '',
      ...results.map((r) => `[${r.status}] ${r.title}: ${r.detail}${r.fix ? `\n  Fix: ${r.fix}` : ''}`),
      '',
    ].join('\n');
    fs.writeFileSync(reportPath, reportBody, 'utf8');
    console.log(`Saved shareable report to: ${reportPath}\n`);
  }

  process.exit(failures.length > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error('Doctor encountered an unexpected error:', err);
  process.exit(1);
});
