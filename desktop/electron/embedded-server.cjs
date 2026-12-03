// 内嵌本地后端（#409/#417）：主进程 fork 独立 Node22 子进程跑 lxserver 后端。
// 注意：Electron 33 内嵌 Node 20 不具备后端依赖的 node:sqlite（Node 22 内置），
// 因此子进程必须使用随包独立 Node22 运行时，不能用 process.execPath(Electron)。
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const { app } = require('electron');

const ADMIN_URL = 'http://127.0.0.1:9527/admin/';

let child = null;
let status = { running: false, pid: null, url: ADMIN_URL };

function resourceBase() {
  // 打包后：resources/embedded-server；开发期：desktop/embedded-server
  return app.isPackaged
    ? path.join(process.resourcesPath, 'embedded-server')
    : path.join(__dirname, '..', 'embedded-server');
}

function serverEntry() {
  return path.join(resourceBase(), 'index.js');
}

// 随包 Node22 运行时（prod）；开发期可用 NM_NODE_BIN 指定本机 Node22，否则兜底 process.execPath。
function nodeBin() {
  const packaged = path.join(resourceBase(), 'node', 'bin', 'node');
  if (app.isPackaged && fs.existsSync(packaged)) return packaged;
  if (process.env.NM_NODE_BIN && fs.existsSync(process.env.NM_NODE_BIN)) return process.env.NM_NODE_BIN;
  return process.execPath;
}

function dataDir() {
  const d = path.join(app.getPath('userData'), 'embedded-data');
  fs.mkdirSync(d, { recursive: true });
  return d;
}

function start() {
  if (child && status.running) return { ...status };
  const entry = serverEntry();
  if (!fs.existsSync(entry)) {
    console.error('[embedded] server entry missing:', entry);
    return { ...status, error: '后端资源缺失' };
  }
  const env = {
    ...process.env,
    PORT: '9527',
    BIND_IP: '127.0.0.1',
    NODE_ENV: 'production',
    DATA_PATH: dataDir(),
    LOG_PATH: path.join(dataDir(), 'logs'),
  };
  try {
    child = spawn(nodeBin(), [entry], { cwd: resourceBase(), env, stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (err) {
    console.error('[embedded] spawn failed:', err && err.message);
    return { ...status, error: String(err && err.message || err) };
  }
  child.stdout.on('data', (d) => console.log('[embedded]', String(d).trim()));
  child.stderr.on('data', (d) => console.error('[embedded:err]', String(d).trim()));
  child.on('exit', (code) => {
    console.log('[embedded] exited, code=', code);
    status.running = false;
    status.pid = null;
    child = null;
  });
  child.on('error', (err) => {
    console.error('[embedded] child error:', err && err.message);
    status.running = false;
    status.pid = null;
    child = null;
  });
  status.running = true;
  status.pid = child.pid;
  return { ...status };
}

function stop() {
  if (child) { try { child.kill(); } catch { /* ignore */ } }
  child = null;
  status.running = false;
  status.pid = null;
}

function getStatus() { return { ...status }; }

module.exports = { start, stop, getStatus, ADMIN_URL };
