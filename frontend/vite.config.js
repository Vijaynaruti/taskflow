import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BACKEND_DIR = path.resolve(__dirname, '..', 'backend');
const BACKEND_ENTRY = path.join(BACKEND_DIR, 'server.js');
const BACKEND_PORT = 5000;

const checkHostPort = (port, host, timeoutMs = 400) =>
  new Promise((resolve) => {
    const socket = new net.Socket();
    let done = false;
    const finish = (ok) => {
      if (done) return;
      done = true;
      socket.destroy();
      resolve(ok);
    };
    socket.setTimeout(timeoutMs);
    socket.once('connect', () => finish(true));
    socket.once('timeout', () => finish(false));
    socket.once('error', () => finish(false));
    socket.connect(port, host);
  });

const isPortOpen = async (port) => {
  const [v4, v6] = await Promise.all([
    checkHostPort(port, '127.0.0.1'),
    checkHostPort(port, '::1'),
  ]);
  return v4 || v6;
};

const waitForHealth = async (port, maxMs = 10000) => {
  const start = Date.now();
  while (Date.now() - start < maxMs) {
    const ok = await new Promise((resolve) => {
      const req = http.get(`http://127.0.0.1:${port}/api/health`, (res) => {
        res.resume();
        resolve(res.statusCode >= 200 && res.statusCode < 500);
      });
      req.setTimeout(600, () => {
        req.destroy();
        resolve(false);
      });
      req.on('error', () => resolve(false));
    });
    if (ok) return true;
    await new Promise((r) => setTimeout(r, 250));
  }
  return false;
};

const autoStartBackendPlugin = () => ({
  name: 'taskflow-auto-start-backend',
  apply: 'serve',
  async configureServer(server) {
    if (!fs.existsSync(BACKEND_ENTRY)) return;

    const alreadyRunning = await isPortOpen(BACKEND_PORT);
    if (alreadyRunning) {
      console.log(`[TaskFlow] Backend already running on http://localhost:${BACKEND_PORT}`);
      return;
    }

    console.log(`[TaskFlow] Starting backend automatically on http://localhost:${BACKEND_PORT}...`);
    const child = spawn(process.execPath, ['server.js'], {
      cwd: BACKEND_DIR,
      stdio: 'inherit',
    });

    const cleanup = () => {
      if (child.exitCode === null && !child.killed) {
        child.kill();
      }
    };

    server.httpServer?.once('close', cleanup);
    process.once('SIGINT', cleanup);
    process.once('SIGTERM', cleanup);
    process.once('exit', cleanup);

    child.on('exit', (code) => {
      if (code && code !== 0) {
        console.error(`[TaskFlow] Backend exited with code ${code}`);
      }
    });

    const ready = await waitForHealth(BACKEND_PORT);
    if (ready) {
      console.log(`[TaskFlow] Backend ready at http://localhost:${BACKEND_PORT}/api/health`);
    }
  },
});

export default defineConfig({
  plugins: [react(), autoStartBackendPlugin()],
  server: {
    port: 5173,
  },
});
