#!/usr/bin/env node
/**
 * KDE Connect Local PC Bridge (zero external dependencies)
 * Connects the installable Material 3 KDE Connect phone/web app
 * to an existing PC running native kdeconnectd / kdeconnect-cli.
 *
 * Usage:
 *   node kdeconnect-bridge.mjs
 *   node kdeconnect-bridge.mjs --port 1765 --token MYCODE
 *
 * Works with older and newer KDE Connect versions on Linux, macOS, and Windows.
 */

import http from 'node:http';
import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const args = process.argv.slice(2);
function getArg(name, fallback) {
  const idx = args.indexOf(name);
  if (idx !== -1 && args[idx + 1]) return args[idx + 1];
  return fallback;
}

const PORT = Number(getArg('--port', process.env.KDEC_BRIDGE_PORT || 1765));
const HOST = getArg('--host', '0.0.0.0');
const TOKEN = getArg(
  '--token',
  process.env.KDEC_BRIDGE_TOKEN || crypto.randomBytes(3).toString('hex').toUpperCase()
);

const sseClients = new Set();
let lastClipboardSnapshot = '';

async function runCli(cliArgs, timeout = 8000) {
  const { stdout, stderr } = await execFileAsync('kdeconnect-cli', cliArgs, {
    timeout,
    windowsHide: true,
    maxBuffer: 2 * 1024 * 1024,
  });
  return { stdout: (stdout || '').trim(), stderr: (stderr || '').trim() };
}

async function detectCliVersion() {
  try {
    const { stdout } = await runCli(['--version'], 4000);
    return stdout || 'kdeconnect-cli';
  } catch {
    return null;
  }
}

function parseDeviceLines(text) {
  const devices = [];
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  for (const line of lines) {
    // Handles both "- Pixel 9: abcdef1234 (paired and reachable)"
    // and "--id-name-only" format "abcdef1234 Pixel 9"
    const dashMatch = line.match(/^-\s+(.+?):\s+([A-Za-z0-9_-]+)\s*(?:\(([^)]*)\))?/);
    if (dashMatch) {
      const [, name, id, flags = ''] = dashMatch;
      const lower = flags.toLowerCase();
      devices.push({
        id,
        name: name.trim(),
        paired: lower.includes('paired'),
        reachable: lower.includes('reachable') || (!lower.includes('unreachable') && lower.includes('online')),
      });
      continue;
    }
    const idNameMatch = line.match(/^([A-Za-z0-9_-]{8,})\s+(.+)$/);
    if (idNameMatch) {
      devices.push({
        id: idNameMatch[1],
        name: idNameMatch[2].trim(),
        paired: true,
        reachable: true,
      });
    }
  }
  return devices;
}

async function listDevices() {
  const map = new Map();
  try {
    const { stdout } = await runCli(['--list-devices']);
    for (const d of parseDeviceLines(stdout)) map.set(d.id, d);
  } catch {
    // Fallback for older kdeconnect-cli versions
    try {
      const { stdout } = await runCli(['--list-available']);
      for (const d of parseDeviceLines(stdout)) {
        map.set(d.id, { ...d, reachable: true });
      }
    } catch {
      return [];
    }
  }

  // Also check reachable devices explicitly
  try {
    const { stdout } = await runCli(['--list-available', '--id-only']);
    const availIds = new Set(stdout.split(/\r?\n/).map((s) => s.trim()).filter(Boolean));
    for (const [id, d] of map.entries()) {
      if (availIds.has(id)) map.set(id, { ...d, reachable: true });
    }
  } catch {
    // ignore
  }

  return Array.from(map.values()).map((d) => ({
    id: d.id,
    name: d.name,
    type: /tab|ipad/i.test(d.name)
      ? 'tablet'
      : /pc|desktop|laptop|thinkpad|linux|fedora|ubuntu|arch|debian/i.test(d.name)
        ? 'laptop'
        : /deck/i.test(d.name)
          ? 'handheld'
          : 'phone',
    os: 'KDE Connect (LAN)',
    paired: d.paired,
    reachable: d.reachable,
    battery: 100,
    charging: false,
    ip: os.hostname(),
    network: 'Local PC Bridge',
    signalStrength: d.reachable ? 4 : 0,
    verificationKey: d.id.slice(0, 12).toUpperCase(),
    lastSeen: d.reachable ? 'Now' : 'Offline',
    kdeVersion: 'Native',
    muted: false,
    locked: false,
  }));
}

async function readPcClipboard() {
  const candidates =
    process.platform === 'darwin'
      ? [['pbpaste', []]]
      : process.platform === 'win32'
        ? [['powershell', ['-NoProfile', '-Command', 'Get-Clipboard']]]
        : [
            ['wl-paste', ['--no-newline']],
            ['xclip', ['-selection', 'clipboard', '-o']],
            ['xsel', ['--clipboard', '--output']],
          ];

  for (const [cmd, cmdArgs] of candidates) {
    try {
      const { stdout } = await execFileAsync(cmd, cmdArgs, { timeout: 2500, windowsHide: true });
      return stdout ?? '';
    } catch {
      // try next tool
    }
  }
  return '';
}

async function writePcClipboard(text) {
  const candidates =
    process.platform === 'darwin'
      ? [['pbcopy', []]]
      : process.platform === 'win32'
        ? [['powershell', ['-NoProfile', '-Command', '$input | Set-Clipboard']]]
        : [
            ['wl-copy', []],
            ['xclip', ['-selection', 'clipboard']],
            ['xsel', ['--clipboard', '--input']],
          ];

  for (const [cmd, cmdArgs] of candidates) {
    try {
      await new Promise((resolve, reject) => {
        const proc = execFile(cmd, cmdArgs, { timeout: 2500, windowsHide: true }, (err) => {
          if (err) reject(err);
          else resolve();
        });
        proc.stdin?.end(text);
      });
      return true;
    } catch {
      // try next tool
    }
  }
  return false;
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type,X-Bridge-Token,X-File-Name',
  });
  res.end(JSON.stringify(data));
}

function readJsonBody(req, limit = 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(new Error('Body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8').trim();
        resolve(raw ? JSON.parse(raw) : {});
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

function readRawBody(req, limit = 50 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(new Error('File exceeds 50 MB limit'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function isAuthorized(req, urlObj) {
  const supplied =
    req.headers['x-bridge-token'] ||
    urlObj.searchParams.get('token') ||
    '';
  return supplied === TOKEN;
}

function isValidDeviceId(id) {
  return /^[A-Za-z0-9_-]{4,80}$/.test(id);
}

function broadcast(event, payload) {
  const data = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(data);
    } catch {
      sseClients.delete(res);
    }
  }
}

// Poll PC clipboard every 2s to push live auto-sync updates to connected phones
setInterval(async () => {
  if (sseClients.size === 0) return;
  try {
    const current = await readPcClipboard();
    if (current && current !== lastClipboardSnapshot && current.length <= 16000) {
      lastClipboardSnapshot = current;
      broadcast('clipboard', { content: current, source: os.hostname(), at: Date.now() });
    }
  } catch {
    // ignore polling errors
  }
}, 2000).unref();

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url || '/', `http://localhost:${PORT}`);
  const pathname = urlObj.pathname;

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type,X-Bridge-Token,X-File-Name',
    });
    res.end();
    return;
  }

  // Public health check (no token exposed)
  if (req.method === 'GET' && pathname === '/api/health') {
    const cliVersion = await detectCliVersion();
    sendJson(res, 200, {
      ok: true,
      hostname: os.hostname(),
      platform: process.platform,
      cliFound: Boolean(cliVersion),
      cliVersion,
      requiresToken: true,
      authenticated: isAuthorized(req, urlObj),
    });
    return;
  }

  if (pathname.startsWith('/api/') && !isAuthorized(req, urlObj)) {
    sendJson(res, 401, { ok: false, error: 'Invalid or missing pairing token' });
    return;
  }

  try {
    if (req.method === 'GET' && pathname === '/api/events') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
        'Access-Control-Allow-Origin': '*',
      });
      res.write(`event: connected\ndata: ${JSON.stringify({ hostname: os.hostname() })}\n\n`);
      sseClients.add(res);
      req.on('close', () => sseClients.delete(res));
      return;
    }

    if (req.method === 'GET' && pathname === '/api/devices') {
      const devices = await listDevices();
      sendJson(res, 200, { ok: true, devices, hostname: os.hostname() });
      return;
    }

    if (req.method === 'POST' && pathname === '/api/refresh') {
      await runCli(['--refresh']);
      const devices = await listDevices();
      broadcast('devices', { devices });
      sendJson(res, 200, { ok: true, devices });
      return;
    }

    if (req.method === 'GET' && pathname === '/api/clipboard') {
      const content = await readPcClipboard();
      sendJson(res, 200, { ok: true, content, hostname: os.hostname() });
      return;
    }

    if (req.method === 'POST' && pathname === '/api/clipboard') {
      const body = await readJsonBody(req);
      const text = String(body.text || '');
      if (!text) return sendJson(res, 400, { ok: false, error: 'Missing text' });
      lastClipboardSnapshot = text;
      const wroteLocal = await writePcClipboard(text);
      sendJson(res, 200, { ok: true, wroteLocal });
      return;
    }

    // Device action routes: /api/devices/:id/:action
    const match = pathname.match(/^\/api\/devices\/([^/]+)\/([a-z-]+)$/);
    if (req.method === 'POST' && match) {
      const deviceId = decodeURIComponent(match[1]);
      const action = match[2];
      if (!isValidDeviceId(deviceId)) {
        return sendJson(res, 400, { ok: false, error: 'Invalid device id' });
      }

      if (action === 'ping') {
        const body = await readJsonBody(req);
        await runCli(['--ping-msg', String(body.message || 'Ping from KDE Connect UI'), '-d', deviceId]);
        return sendJson(res, 200, { ok: true });
      }

      if (action === 'ring') {
        await runCli(['--ring', '-d', deviceId]);
        return sendJson(res, 200, { ok: true });
      }

      if (action === 'lock') {
        await runCli(['--lock', '-d', deviceId]);
        return sendJson(res, 200, { ok: true });
      }

      if (action === 'pair') {
        await runCli(['--pair', '-d', deviceId]);
        return sendJson(res, 200, { ok: true });
      }

      if (action === 'unpair') {
        await runCli(['--unpair', '-d', deviceId]);
        return sendJson(res, 200, { ok: true });
      }

      if (action === 'clipboard') {
        const body = await readJsonBody(req);
        const text = String(body.text || '');
        if (!text) return sendJson(res, 400, { ok: false, error: 'Missing text' });
        lastClipboardSnapshot = text;
        await writePcClipboard(text);
        try {
          await runCli(['--share-text', text, '-d', deviceId]);
        } catch {
          // Older kdeconnect-cli versions might not support --share-text
        }
        return sendJson(res, 200, { ok: true });
      }

      if (action === 'share-url') {
        const body = await readJsonBody(req);
        const url = String(body.url || '');
        if (!/^https?:\/\//i.test(url)) {
          return sendJson(res, 400, { ok: false, error: 'URL must start with http:// or https://' });
        }
        await runCli(['--share', url, '-d', deviceId]);
        return sendJson(res, 200, { ok: true });
      }

      if (action === 'share-file') {
        const rawName = String(req.headers['x-file-name'] || 'upload.bin');
        const safeName = path.basename(decodeURIComponent(rawName)).replace(/[^A-Za-z0-9._-]/g, '_');
        const buf = await readRawBody(req);
        const tempPath = path.join(os.tmpdir(), `kdec_${Date.now()}_${safeName}`);
        fs.writeFileSync(tempPath, buf);
        await runCli(['--share', tempPath, '-d', deviceId], 30000);
        setTimeout(() => fs.unlink(tempPath, () => {}), 60000).unref();
        return sendJson(res, 200, { ok: true, filename: safeName });
      }

      if (action === 'sms') {
        const body = await readJsonBody(req);
        const message = String(body.message || '');
        const destination = String(body.destination || '');
        if (!message || !destination) {
          return sendJson(res, 400, { ok: false, error: 'Missing message or destination' });
        }
        await runCli(['--send-sms', message, '--destination', destination, '-d', deviceId]);
        return sendJson(res, 200, { ok: true });
      }

      return sendJson(res, 404, { ok: false, error: 'Unknown device action' });
    }

    sendJson(res, 404, { ok: false, error: 'Not found' });
  } catch (err) {
    sendJson(res, 500, { ok: false, error: err instanceof Error ? err.message : String(err) });
  }
});

server.listen(PORT, HOST, () => {
  const ips = [];
  for (const list of Object.values(os.networkInterfaces())) {
    for (const entry of list || []) {
      if (entry.family === 'IPv4' && !entry.internal) ips.push(entry.address);
    }
  }
  console.log('\n  KDE Connect Local PC Bridge running');
  console.log('  -----------------------------------');
  console.log(`  Local URL : http://127.0.0.1:${PORT}`);
  for (const ip of ips) {
    console.log(`  Phone URL : http://${ip}:${PORT}`);
  }
  console.log(`  Token     : ${TOKEN}`);
  console.log('\n  Paste the Phone URL and Token into the app under "Connect PC".\n');
});
