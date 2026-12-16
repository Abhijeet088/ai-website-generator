import { spawn } from 'node:child_process';

const isWindows = process.platform === 'win32';
const npmCmd = isWindows ? 'npm.cmd' : 'npm';

const serverProc = spawn(process.execPath, ['server/index.js'], {
  stdio: 'inherit',
});

const viteProc = spawn(npmCmd, ['run', 'dev:client'], {
  stdio: 'inherit',
  shell: isWindows,
});

const shutdown = (code = 0) => {
  if (!serverProc.killed) serverProc.kill();
  if (!viteProc.killed) viteProc.kill();
  process.exit(code);
};

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
serverProc.on('exit', (code) => {
  if (code && code !== 0) {
    console.error(`API server exited with code ${code}`);
  }
});
viteProc.on('exit', (code) => shutdown(code ?? 0));
