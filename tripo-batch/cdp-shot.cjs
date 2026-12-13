// CDP-Screenshot mit echter Wartezeit + Konsolen-Logging.
const { spawn } = require('child_process');
const fs = require('fs');
const http = require('http');

const URL = process.argv[2];
const OUT = process.argv[3];
const WAIT = parseInt(process.argv[4] || '9000', 10);
const PORT = 9335;

function getJson(path) {
  return new Promise((res, rej) => {
    http.get({ host: '127.0.0.1', port: PORT, path }, (r) => {
      let d = '';
      r.on('data', (c) => (d += c));
      r.on('end', () => res(JSON.parse(d)));
    }).on('error', rej);
  });
}

(async () => {
  const chrome = spawn('chromium', [
    '--headless=new', '--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
    '--hide-scrollbars', '--window-size=1280,800', `--remote-debugging-port=${PORT}`,
    'about:blank',
  ], { stdio: 'ignore' });
  let target;
  for (let i = 0; i < 20; i++) {
    await new Promise((r) => setTimeout(r, 500));
    try {
      const list = await getJson('/json/list');
      target = list.find((t) => t.type === 'page');
      if (target) break;
    } catch {}
  }
  if (!target) { console.error('no target'); chrome.kill(); process.exit(1); }
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  let id = 0;
  const pending = new Map();
  const send = (method, params = {}) => new Promise((res) => {
    const mid = ++id;
    pending.set(mid, res);
    ws.send(JSON.stringify({ id: mid, method, params }));
  });
  const logs = [];
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); return; }
    if (msg.method === 'Runtime.consoleAPICalled') {
      logs.push('console: ' + msg.params.args.map((a) => a.value || a.description || '').join(' '));
    }
    if (msg.method === 'Runtime.exceptionThrown') {
      logs.push('EXCEPTION: ' + (msg.params.exceptionDetails.exception.description || msg.params.exceptionDetails.text));
    }
  };
  await new Promise((r) => (ws.onopen = r));
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Page.navigate', { url: URL });
  await new Promise((r) => setTimeout(r, WAIT));
  const info = await send('Runtime.evaluate', {
    expression: `JSON.stringify({
      pg: !!window.__pg,
      children: window.__pg ? window.__pg.scene.children.length : -1,
      cam: window.__pg ? window.__pg.camera.position.toArray().map(v=>v.toFixed(3)) : null,
      walk: window.__pg ? window.__pg.walkMode() : null
    })`,
    returnByValue: true,
  });
  console.log('STATE:', info.result && info.result.result ? info.result.result.value : JSON.stringify(info));
  logs.slice(-12).forEach((l) => console.log(l.slice(0, 220)));
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(OUT, Buffer.from(shot.result.data, 'base64'));
  console.log('saved', OUT);
  chrome.kill();
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
