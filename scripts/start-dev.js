const { spawn } = require('child_process');
const http = require('http');
const net = require('net');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const BACKEND_PORT = Number(process.env.BACKEND_PORT || 5000);
const FRONTEND_PORT = Number(process.env.FRONTEND_PORT || 5173);
const isWindows = process.platform === 'win32';
const npmCmd = isWindows ? 'npm.cmd' : 'npm';

const children = [];
let shuttingDown = false;

const checkSingleHostPort = (port, host, timeoutMs = 400) =>
  new Promise((resolve) => {
    const socket = new net.Socket();
    let done = false;
    const finish = (result) => {
      if (done) return;
      done = true;
      socket.destroy();
      resolve(result);
    };
    socket.setTimeout(timeoutMs);
    socket.once('connect', () => finish(true));
    socket.once('timeout', () => finish(false));
    socket.once('error', () => finish(false));
    socket.connect(port, host);
  });

const checkPortOpen = async (port, timeoutMs = 400) => {
  const [v4, v6] = await Promise.all([
    checkSingleHostPort(port, '127.0.0.1', timeoutMs),
    checkSingleHostPort(port, '::1', timeoutMs),
  ]);
  return v4 || v6;
};

const checkBackendHealth = (port, timeoutMs = 800) =>
  new Promise((resolve) => {
    const req = http.get(`http://127.0.0.1:${port}/api/health`, (res) => {
      res.resume();
      resolve(res.statusCode >= 200 && res.statusCode < 500);
    });
    req.setTimeout(timeoutMs, () => {
      req.destroy();
      resolve(false);
    });
    req.on('error', () => resolve(false));
  });

const waitForBackend = async (port, maxMs = 15000) => {
  const start = Date.now();
  while (Date.now() - start < maxMs) {
    if (await checkBackendHealth(port)) return true;
    await new Promise((r) => setTimeout(r, 400));
  }
  return false;
};

const pipePrefixed = (stream, prefix) => {
  let buffer = '';
  stream.on('data', (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() || '';
    for (const line of lines) {
      if (line.length > 0) console.log(`${prefix} ${line}`);
    }
  });
  stream.on('end', () => {
    if (buffer.length > 0) console.log(`${prefix} ${buffer}`);
  });
};

const startProcess = (name, cwd, args) => {
  const child = isWindows
    ? spawn(`${npmCmd} ${args.join(' ')}`, {
        cwd,
        shell: true,
        stdio: ['ignore', 'pipe', 'pipe'],
      })
    : spawn(npmCmd, args, {
        cwd,
        stdio: ['ignore', 'pipe', 'pipe'],
      });
  children.push(child);
  pipePrefixed(child.stdout, `[${name}]`);
  pipePrefixed(child.stderr, `[${name}]`);
  child.on('exit', (code) => {
    if (!shuttingDown && code !== 0 && code !== null) {
      console.error(`[${name}] exited with code ${code}`);
    }
  });
  return child;
};

const shutdown = () => {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log('\nStopping TaskFlow dev processes...');
  for (const child of children) {
    if (child.killed || child.exitCode !== null) continue;
    if (isWindows) {
      spawn('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
    } else {
      child.kill('SIGTERM');
    }
  }
  setTimeout(() => process.exit(0), 400);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

const main = async () => {
  console.log('Starting TaskFlow...');

  const backendUp = await checkPortOpen(BACKEND_PORT);
  if (backendUp) {
    console.log(`[backend] Already running on http://localhost:${BACKEND_PORT} (reusing).`);
  } else {
    console.log(`[backend] Starting on http://localhost:${BACKEND_PORT}...`);
    startProcess('backend', path.join(ROOT, 'backend'), ['run', 'dev']);
    const ready = await waitForBackend(BACKEND_PORT);
    if (ready) {
      console.log(`[backend] Ready at http://localhost:${BACKEND_PORT}/api/health`);
    } else {
      console.warn('[backend] Still starting up — check the logs above if API calls fail.');
    }
  }

  const frontendUp = await checkPortOpen(FRONTEND_PORT);
  if (frontendUp) {
    console.log(`[frontend] Already running on http://localhost:${FRONTEND_PORT} (open this URL in your browser).`);
  } else {
    console.log(`[frontend] Starting on http://localhost:${FRONTEND_PORT}...`);
    startProcess('frontend', path.join(ROOT, 'frontend'), ['run', 'dev']);
  }

  console.log(`\nTaskFlow UI:  http://localhost:${FRONTEND_PORT}`);
  console.log(`TaskFlow API: http://localhost:${BACKEND_PORT}/api/health`);
  console.log('Press Ctrl+C to stop processes started by this terminal.\n');

  if (children.length === 0) {
    console.log('Both backend and frontend are already running. Nothing new to start.');
    process.exit(0);
  }
};

main().catch((err) => {
  console.error('Failed to start TaskFlow:', err.message);
  process.exit(1);
});
