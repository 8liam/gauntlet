// Restrict the Playwright MCP transport to screenshots and coordinate input.
const { spawn } = require('node:child_process');
const { createInterface } = require('node:readline');

const allowed = new Set([
  'browser_navigate', 'browser_take_screenshot', 'browser_press_key', 'browser_wait_for',
  'browser_mouse_click_xy', 'browser_mouse_move_xy', 'browser_mouse_down', 'browser_mouse_up',
  'browser_mouse_drag_xy', 'browser_mouse_wheel',
]);
const child = spawn(process.env.PW_MCP, [...process.argv.slice(2),
  '--snapshot-mode', 'none', '--caps', 'vision', '--image-responses', 'only',
], { stdio: ['pipe', 'pipe', 'inherit'] });
const pending = new Map();
const send = packet => process.stdout.write(JSON.stringify(packet) + '\n');

createInterface({ input: process.stdin }).on('line', line => {
  const message = JSON.parse(line);
  if (message.method === 'tools/call' && !allowed.has(message.params.name)) {
    send({ jsonrpc: '2.0', id: message.id, error: { code: -32601, message: 'Tool disabled' } });
    return;
  }
  if (message.method === 'tools/call' && message.params.name === 'browser_wait_for') {
    delete message.params.arguments?.text;
    delete message.params.arguments?.textGone;
  }
  if (message.id !== undefined) pending.set(message.id, message.method);
  child.stdin.write(JSON.stringify(message) + '\n');
}).on('close', () => child.stdin.end());

createInterface({ input: child.stdout }).on('line', line => {
  const message = JSON.parse(line);
  const method = pending.get(message.id);
  pending.delete(message.id);
  if (method === 'tools/list' && message.result) {
    message.result.tools = message.result.tools.filter(tool => allowed.has(tool.name));
  }
  if (method === 'tools/call' && message.result) {
    const images = message.result.content?.filter(part => part.type === 'image') || [];
    message.result = {
      isError: Boolean(message.result.isError),
      content: images.length ? images : [{ type: 'text', text: message.result.isError ? 'Action failed' : 'Action completed' }],
    };
  }
  send(message);
});
child.on('exit', code => process.exit(code ?? 1));
