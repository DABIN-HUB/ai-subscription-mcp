import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { tmpdir } from 'node:os';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

export async function withServer(run, version = '2025-11-25', args = [fileURLToPath(new URL('../dist/index.js', import.meta.url))], command = process.execPath) {
  const child = spawn(command, args, { cwd: tmpdir(), env: { ...process.env, AI_SUBSCRIPTION_MCP_PUBLIC_DATA: '0' }, stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true });
  const closed = once(child, 'close');
  const timer = setTimeout(() => child.kill(), 15000);
  const lines = createInterface({ input: child.stdout })[Symbol.asyncIterator]();
  let stderr = '';
  child.stderr.setEncoding('utf8').on('data', chunk => { stderr += chunk; });
  const modern = version === '2026-07-28';
  let id = 0;
  function send(message) { child.stdin.write(JSON.stringify({ jsonrpc: '2.0', ...message }) + '\n'); }
  async function rpc(method, params = {}) {
    const requestId = ++id;
    send({ id: requestId, method, params: modern ? { ...params, _meta: { 'io.modelcontextprotocol/protocolVersion': version, 'io.modelcontextprotocol/clientCapabilities': {} } } : params });
    const line = await lines.next();
    assert.equal(line.done, false, `No reply to ${method}: ${stderr}`);
    const reply = JSON.parse(line.value);
    assert.equal(reply.id, requestId);
    return reply;
  }
  async function call(name, args = {}) {
    const reply = await rpc('tools/call', { name, arguments: args });
    assert.equal(reply.error, undefined, JSON.stringify(reply.error));
    const { structuredContent, content } = reply.result;
    assert.deepEqual(JSON.parse(content[0].text), structuredContent);
    return structuredContent;
  }
  try {
    const init = modern ? await rpc('server/discover') : await rpc('initialize', { protocolVersion: version, capabilities: {}, clientInfo: { name: 'wire-test', version: '1.0.0' } });
    assert.equal(init.error, undefined, JSON.stringify(init.error));
    if (!modern) send({ method: 'notifications/initialized' });
    await run({ rpc, call, init: init.result });
    child.stdin.end();
    assert.equal((await lines.next()).done, true, 'Unexpected extra stdout');
    assert.deepEqual(await closed, [0, null]);
    assert.equal(stderr, '');
  } finally {
    clearTimeout(timer);
    if (child.exitCode === null && child.signalCode === null) child.kill();
    await closed;
  }
}
