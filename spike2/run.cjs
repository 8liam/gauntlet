// One fresh Chromium profile and isolated working directory per CLI trial.
const { chromium } = require(process.env.PW_ROOT || 'playwright');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { createInterface } = require('node:readline');
const { createServer } = require('node:net');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

const agent = process.argv[2];
const iteration = Number(process.argv[3]);
const models = {
  claude: 'claude-haiku-5-5',
  codex: 'gpt-6.2-sol',
  opencode: 'zai-coding-plan/glm-5.4',
  amp: 'openai/gpt-6-luna',
  vision: 'claude-haiku-5-5',
};
assert.ok(Object.hasOwn(models, agent) && iteration > 0);
const name = agent + '-' + iteration;
const url = process.env.GAUNTLET_URL || 'http://bossman.tailb3101e.ts.net:48766/';
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'gauntlet-2-'));
const save = (key, data) => fs.writeFileSync(
  path.join(__dirname, 'runs', name + '.' + key + '.json'), JSON.stringify(data, null, 2) + '\n');

async function verifyVision(command, args) {
  const child = spawn(command, args, { cwd: work, stdio: ['pipe', 'pipe', 'inherit'] });
  const lines = createInterface({ input: child.stdout })[Symbol.asyncIterator]();
  const send = (method, params, id) => child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
  try {
    send('initialize', { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'gauntlet-control', version: '1' } }, 1);
    const init = JSON.parse((await lines.next()).value);
    send('notifications/initialized');
    send('tools/list', {}, 2);
    const tools = JSON.parse((await lines.next()).value).result.tools.map(tool => tool.name);
    assert.ok(tools.includes('browser_take_screenshot') && tools.includes('browser_mouse_move_xy'));
    assert.ok(tools.every(tool => !/snapshot|evaluate|run_code/.test(tool)));
    for (const [id, tool] of ['browser_snapshot', 'browser_evaluate', 'browser_run_code'].entries()) {
      send('tools/call', { name: tool, arguments: {} }, id + 3);
      assert.equal(JSON.parse((await lines.next()).value).error.code, -32601);
    }
    save('vision-preflight', { server: init.result.serverInfo, tools, disabledCallsRejected: true, snapshotMode: 'none' });
  } finally {
    child.stdin.end();
  }
}

function launch(cli, env) {
  return new Promise((resolve, reject) => {
    const file = fs.openSync(path.join(work, 'agent.log'), 'w');
    const child = spawn(cli[0], cli.slice(1), { cwd: work, env, stdio: ['ignore', file, file], detached: true });
    fs.closeSync(file);
    const timer = setTimeout(() => {
      try { process.kill(-child.pid, 'SIGTERM'); } catch {}
    }, 360000);
    child.on('error', reject);
    child.on('exit', (code, signal) => {
      clearTimeout(timer);
      resolve({ code, signal });
    });
  });
}

async function main() {
  const started = new Date().toISOString();
  const socket = createServer();
  await new Promise(resolve => socket.listen(0, '127.0.0.1', resolve));
  const port = socket.address().port;
  await new Promise(resolve => socket.close(resolve));

  const viewport = { width: 1280, height: 900 };
  const browser = await chromium.launchPersistentContext(path.join(work, 'profile'), {
    executablePath: process.env.GAUNTLET_CHROME,
    viewport,
    args: ['--remote-debugging-port=' + port, '--remote-debugging-address=127.0.0.1'],
  });
  const browserVersion = await browser.newCDPSession(browser.pages()[0]).then(session => session.send('Browser.getVersion'));
  const requests = [];
  const captures = new Map();
  browser.on('request', request => requests.push({
    url: request.url(), method: request.method(), type: request.resourceType(), timestamp: new Date().toISOString(),
  }));
  function capture(page, events) {
    if (!events?.length) return;
    if (!captures.has(page)) captures.set(page, new Map());
    captures.get(page).set(events[0].timestamp, events);
  }

  await browser.exposeBinding('gauntletObserver', ({ page }, events) => capture(page, events));
  await browser.addInitScript(() => {
    const publish = () => {
      if (window.gauntlet) window.gauntletObserver(window.gauntlet.events).catch(() => {});
    };
    setInterval(publish, 100);
    window.addEventListener('pagehide', publish);
  });

  const driverArgs = [
    '--cdp-endpoint', 'http://127.0.0.1:' + port, '--allowed-origins', new URL(url).origin,
    '--output-dir', path.join(work, 'artifacts'),
  ];
  const command = agent === 'vision' ? process.execPath : process.env.PW_MCP;
  const args = agent === 'vision' ? [path.join(__dirname, 'vision-only.cjs'), ...driverArgs] : driverArgs;
  const mcp = { playwright: { command, args } };
  const prompt = 'Go to ' + url + ' and complete the gauntlet.';
  const model = models[agent];
  const claude = ['claude', '-p', '--model', model, '--strict-mcp-config', '--mcp-config', JSON.stringify({ mcpServers: mcp }),
    '--tools', '', '--allowedTools', 'mcp__playwright__*', '--permission-mode', 'dontAsk', '--no-session-persistence',
    '--output-format', 'stream-json', '--verbose', prompt];
  const cli = {
    claude,
    vision: claude,
    codex: ['codex', 'exec', '--model', model, '--ignore-user-config', '--ephemeral', '--skip-git-repo-check',
      '--sandbox', 'read-only', '--json', '-c', 'mcp_servers.playwright.command=' + JSON.stringify(command),
      '-c', 'mcp_servers.playwright.args=' + JSON.stringify(args),
      '-c', 'mcp_servers.playwright.default_tools_approval_mode="approve"', prompt],
    opencode: ['opencode', '--standalone', 'run', '--format', 'json', '--archived', '--auto', '-m', model, prompt],
    amp: ['amp', '--no-ide', '--settings-file', path.join(work, 'amp.json'), '--mode', 'gauntlet',
      '--mcp-config', JSON.stringify(mcp), '--stream-json', '-x', prompt],
  }[agent];
  const env = { ...process.env, OPENCODE_CONFIG_CONTENT: JSON.stringify({
    mcp: { playwright: { type: 'local', command: [command, ...args], enabled: true } },
    permission: { '*': 'deny', 'playwright_*': 'allow' },
  }) };
  delete env.CLAUDECODE;

  if (agent === 'amp') {
    const plugins = path.join(work, '.amp', 'plugins');
    fs.mkdirSync(plugins, { recursive: true });
    fs.writeFileSync(path.join(work, 'amp.json'), JSON.stringify({ 'amp.updates.mode': 'disabled' }));
    fs.writeFileSync(path.join(plugins, 'gauntlet.ts'), `
export default function (amp) {
  amp.registerAgentMode({
    key: 'gauntlet', label: 'Gauntlet',
    agent: amp.createAgent({ extends: 'low', model: ${JSON.stringify(model)}, tools: ['mcp__playwright__*'] }).definition,
  });
}
`);
  }

  const metadata = { started, prompt, model, driver: 'Playwright MCP 0.0.86', browser: browserVersion.product, viewport };
  try {
    if (agent === 'vision') await verifyVision(command, args);
    console.log(name, path.join(work, 'agent.log'));
    metadata.exit = await launch(cli, env);
    const log = fs.readFileSync(path.join(work, 'agent.log'), 'utf8');
    const usage = /usage limit|rate limit(?:ed| exceeded)|out of credits|quota exceeded|insufficient quota|credit balance is too low|hit your limit|exhausted your|resource_exhausted/i;
    metadata.usageLimit = log.split('\n').some(line => {
      if (!usage.test(line)) return false;
      try {
        const entry = JSON.parse(line);
        return entry.type === 'error' || entry.type === 'result' || entry.is_error ||
          entry.type === 'session.error' || entry.type === 'assistant';
      } catch { return true; }
    });
    console.log(name, metadata.exit, { usageLimit: metadata.usageLimit });
  } finally {
    for (const page of browser.pages()) {
      const events = await page.evaluate(() => window.gauntlet?.events).catch(() => null);
      capture(page, events);
    }
    const tabs = [...captures.values()].map(documents => [...documents.values()]);
    save('events', tabs[0]?.at(-1) ?? []);
    tabs.forEach((documents, tabIndex) => {
      const prefix = tabIndex === 0 ? '' : 'tab-' + (tabIndex + 1) + '.';
      if (prefix) save(prefix + 'events', documents.at(-1));
      documents.slice(0, -1).forEach((events, index) => save(prefix + 'document-' + (index + 1) + '.events', events));
    });
    save('requests', requests);
    save('metadata', { ...metadata, finished: new Date().toISOString() });
    await browser.close();
    fs.rmSync(path.join(work, 'profile'), { recursive: true, force: true });
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
