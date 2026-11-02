const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const vm = require('node:vm');
const source = fs.readFileSync('app/(student)/student/_components/student-back-button.tsx', 'utf8');
const ast = ts.createSourceFile('back.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
let handler;
function find(node) { if (ts.isFunctionDeclaration(node) && node.name?.text === 'handleBack') handler = node; ts.forEachChild(node, find); }
find(ast);
function setup(canGoBack) {
  const calls = []; const timers = [];
  const history = { length: 3, state: { preserved: true, studoraNavigation: { canGoBack } }, replaceState(state) { this.state = state; } };
  const context = vm.createContext({ pending: false, setPending() {}, timerRef: {},
    fallbackHref: '/student/settings', window: { history, location: { href: '/student/settings/security' } },
    router: { back: () => calls.push('back'), replace: href => calls.push(href) },
    setTimeout: fn => timers.push(fn),
  });
  vm.runInContext(ts.transpileModule(handler.getText(ast), { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText, context);
  return { context, calls, timers, history };
}
test('direct visits use a safe replacement instead of unrelated browser history', () => {
  const { context, calls, history } = setup(false); context.handleBack();
  assert.deepEqual(calls, ['/student/settings']);
  assert.equal(history.state.preserved, true);
  assert.equal(history.state.studoraNavigation.canGoBack, false);
});
test('known in-app back navigation is not overridden after the URL changes', () => {
  const { context, calls, timers } = setup(true); context.handleBack();
  context.window.location.href = '/student/profile'; timers[0]();
  assert.deepEqual(calls, ['back']);
});
test('stuck or duplicate history entries fall back safely', () => {
  const { context, calls, timers } = setup(true); context.handleBack(); timers[0]();
  assert.deepEqual(calls, ['back', '/student/settings']);
});
