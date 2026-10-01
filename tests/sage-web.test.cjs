const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');
function load(file, mocks = {}) {
  const code = ts.transpileModule(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText;
  const module = { exports: {} };
  new Function('require', 'module', 'exports', code)(name => name in mocks ? mocks[name] : require(name), module, module.exports);
  return module.exports;
}
const modes = load('lib/sage-response-modes.ts');
const stream = load('lib/ai-text-stream.ts');
const modelRouting = load('lib/sage-model-routing.ts');
const sources = load('lib/sage-research-sources.ts');
const consumer = load('app/(student)/student/_components/tools/shared/consume-text-stream.ts');
function routeHarness({ document = false, allowed = true } = {}) {
  const calls = []; const writes = []; let retrieved = 0;
  const session = { id: 'session', messages: [{ role: 'ASSISTANT', content: 'PRIVATE HISTORY' }], toolSession: { id: 'tool', title: 'Sage', uploadedDocumentId: document ? 'doc' : null } };
  const mocks = {
    '@/app/generated/prisma/client': { ChatRole: { USER: 'USER', ASSISTANT: 'ASSISTANT' }, ToolSessionStatus: { COMPLETED: 'COMPLETED' } },
    '@/lib/api-rate-limit': { checkApiRateLimit: async () => null },
    '@/lib/auth/current-user': { requireCurrentUser: async () => ({ id: 'viewer' }), requireStudentUser: async () => ({ id: 'viewer' }) },
    '@/lib/prisma': { sageChatSession: { findFirst: async () => session, update: async () => ({}) }, sageChatMessage: { create: async ({ data }) => { writes.push(data); return { id: String(writes.length) }; } }, toolSession: { update: async () => ({}) } },
    '@/lib/student-tool-access': { checkSageAccess: async () => ({ allowed, error: 'Upgrade to use Sage' }) },
    '@/lib/resource-ai-retrieval': { retrieveResourceAiContext: async () => { retrieved++; return { contextText: 'PRIVATE PDF', citations: [] }; } },
    '@/lib/sage-chat-title': { updateSageTitleFromUserMessage: async () => {} },
    '@/lib/sage-response-modes': modes, '@/lib/sage-model-routing': modelRouting, '@/lib/sage-research-sources': sources, '@/lib/ai-text-stream': stream,
    'groq-sdk': class { constructor() { this.chat = { completions: { create: async options => { calls.push(options); if (!options.stream) return { choices: [{ message: { content: '## Short answer\nCurrent findings.\n## Confidence\nHigh', executed_tools: [{ search_results: { results: [{ title: 'Verified source', url: 'https://example.org/research' }] } }] } }] }; return (async function* () { yield { choices: [{ delta: { content: 'A clear explanation.', ...(options.tools ? {executed_tools: [{browser_results: [{url: 'https://example.org/research'}]}]} : {}) } }] }; })(); } } }; } },
  };
  const route = load('app/api/sage/sessions/[sessionId]/messages/route.ts', mocks);
  return { calls, writes, get retrieved() { return retrieved; }, async send(mode) { return route.POST(new Request('http://localhost/api/sage', { method: 'POST', body: JSON.stringify({ message: 'Explain photosynthesis', mode }) }), { params: Promise.resolve({ sessionId: 'session' }) }); }, mocks };
}
process.env.SAGE_GROQ_API_KEY = 'test-only';
test('text arrives before model completion and before database finalization', async () => {
  let continueModel;
  const modelWait = new Promise(resolve => { continueModel = resolve; });
  let finishSave;
  const saveWait = new Promise(resolve => { finishSave = resolve; });
  let saved = false;
  const output = stream.streamGroqCompletion({
    groqStream: (async function* () {
      yield { choices: [{ delta: { content: 'First part' } }] };
      await modelWait;
      yield { choices: [{ delta: { content: ' second part' } }] };
    })(),
    fallbackText: () => '',
    finalize: async text => { await saveWait; saved = true; return { text }; },
  });
  const reader = output.getReader();
  const decoder = new TextDecoder();
  assert.match(decoder.decode((await reader.read()).value), /"type":"start"/);
  assert.match(decoder.decode((await reader.read()).value), /First part/);
  assert.equal(saved, false);
  continueModel();
  assert.match(decoder.decode((await reader.read()).value), /second part/);
  assert.equal(saved, false);
  finishSave();
  assert.match(decoder.decode((await reader.read()).value), /"type":"done"/);
  assert.equal(saved, true);
  assert.equal((await reader.read()).done, true);
});
test('Study has room for a worked lesson', () => {
  assert.ok(modelRouting.getSageModelRoute({ mode: 'study', message: 'Explain variables', isDocument: false }).maxCompletionTokens >= 3000);
  assert.match(modes.getModeSystemInstruction('study'), /step by step/);
});
test('Study reaches the provider with document context and streams its final answer', async () => {
  const h = routeHarness({ document: true }); const response = await h.send('study'); const deltas = [];
  const result = await consumer.consumeNdjsonTextStream(response, text => deltas.push(text));
  assert.equal(h.retrieved, 1); assert.match(h.calls[0].messages[0].content, /Study Mode/);
  assert.ok(h.calls[0].messages.some(m => m.content.includes('PRIVATE PDF')));
  assert.equal(deltas.join(''), 'A clear explanation.'); assert.equal(result.text, deltas.join(''));
  assert.equal(h.writes.at(-1).role, 'ASSISTANT');
});
test('Research uses the research model and verified sources without sending private PDF or history', async () => {
  const h = routeHarness({ document: true }); const response = await h.send('research');
  const result = await consumer.consumeNdjsonTextStream(response, () => {});
  assert.equal(h.retrieved, 0); assert.equal(h.calls[0].stream, true); assert.deepEqual(h.calls[0].tools, [{type: 'browser_search'}]);
  assert.equal(h.calls[0].model, modelRouting.getSageModelRoute({ mode: 'research', message: '', isDocument: true }).model);
  assert.doesNotMatch(JSON.stringify(h.calls[0].messages), /PRIVATE PDF|PRIVATE HISTORY/);
  assert.match(result.text, /https:\/\/example.org\/research/); assert.equal(result.citations.length, 1);
});
test('Invalid modes and access gating never call the provider', async () => {
  const h = routeHarness(); assert.equal((await h.send('unknown')).status, 400); assert.equal(h.calls.length, 0);
  const denied = routeHarness({ allowed: false }); assert.equal((await denied.send('study')).status, 429); assert.equal(denied.calls.length, 0);
});
test('Uploaded PDFs reject Research before looking up context or charging access', async () => {
  const h = routeHarness(); let accessed = false;
  const route = load('app/api/student/tools/sage/temporary-messages/route.ts', { ...h.mocks,
    '@/lib/student-tool-access': { checkSageAccess: async () => { accessed = true; throw Error('Unexpected charge'); } },
    '@/lib/sage-temporary-sessions': { persistTemporarySageTurn: async () => ({}) },
    '@/lib/temporary-pdf-cache': { getTemporaryPdfContext: async () => { throw Error('Unexpected retrieval'); }, selectTemporaryPdfContext: () => '' },
  });
  const response = await route.POST(new Request('http://localhost/api/sage', { method: 'POST', body: JSON.stringify({ message: 'Explain this PDF', mode: 'research', sessionId: 'temporary' }) }));
  assert.equal(response.status, 400); assert.match((await response.json()).error, /Research searches the internet/); assert.equal(accessed, false);
});
test('NDJSON handles split UTF-8 chunks and final references, and rejects truncated responses', async () => {
  const bytes = new TextEncoder().encode(JSON.stringify({ type: 'delta', text: 'Hello \u{1F331}' }) + '\n' + JSON.stringify({ type: 'done', text: 'Hello \u{1F331}', citations: ['source'] }));
  const response = new Response(new ReadableStream({ start(c) { for (const byte of bytes) c.enqueue(Uint8Array.of(byte)); c.close(); } }));
  const deltas = []; const result = await consumer.consumeNdjsonTextStream(response, text => deltas.push(text));
  assert.equal(result.text, deltas.join('')); assert.deepEqual(result.citations, ['source']);
  await assert.rejects(consumer.consumeNdjsonTextStream(new Response('{"type":"delta","text":"partial"}\n'), () => {}), /ended unexpectedly/);
});

test('PDF upload reports measured progress, then processing, and passes abort through extraction', async () => {
  const originalFetch = global.fetch; const OriginalXHR = global.XMLHttpRequest;
  const stages = []; const progress = []; const requests = [];
  const controller = new AbortController();
  global.fetch = async (url, options) => { requests.push({ url, options }); return Response.json(String(url).endsWith('/presign') ? { uploadUrl: 'https://storage.example/upload', fileKey: 'key', uploadHeaders: { 'Content-Type': 'application/pdf' } } : { chunks: [{ text: 'Readable PDF' }], sessionId: 'temporary', persistedSessionId: 'saved', pageCount: 2 }); };
  global.XMLHttpRequest = class {
    constructor() { this.upload = {}; this.status = 200; }
    open(method, url) { assert.equal(method, 'PUT'); assert.equal(url, 'https://storage.example/upload'); }
    setRequestHeader() {}
    send() { this.upload.onprogress({ lengthComputable: true, loaded: 50, total: 100 }); this.onload(); }
    abort() { this.onabort(); }
  };
  try {
    const extraction = load('app/(student)/student/_components/tools/shared/temporary-pdf-extraction.ts');
    const result = await extraction.extractTemporaryPdfText({ file: new File(['pdf'], 'notes.pdf', { type: 'application/pdf' }), source: 'sage-upload', signal: controller.signal, onProgress: value => progress.push(value), onStage: value => stages.push(value) });
    assert.deepEqual(stages, ['uploading', 'processing']); assert.deepEqual(progress, [50]); assert.equal(result.sessionId, 'temporary');
    assert.ok(requests.every(request => request.options.signal === controller.signal));
  } finally { global.fetch = originalFetch; global.XMLHttpRequest = OriginalXHR; }
});
test('Cancelling an upload stops the transfer before PDF processing', async () => {
  const originalFetch = global.fetch; const OriginalXHR = global.XMLHttpRequest; let requests = 0;
  const controller = new AbortController();
  global.fetch = async () => { requests++; return Response.json({ uploadUrl: 'https://storage.example/upload', fileKey: 'key' }); };
  global.XMLHttpRequest = class { constructor() { this.upload = {}; } open() {} setRequestHeader() {} send() { controller.abort(); } abort() { this.onabort(); } };
  try {
    const extraction = load('app/(student)/student/_components/tools/shared/temporary-pdf-extraction.ts');
    await assert.rejects(extraction.extractTemporaryPdfText({ file: new File(['pdf'], 'notes.pdf'), source: 'sage-upload', signal: controller.signal, onProgress: () => {} }), { name: 'AbortError' });
    assert.equal(requests, 1);
  } finally { global.fetch = originalFetch; global.XMLHttpRequest = OriginalXHR; }
});
