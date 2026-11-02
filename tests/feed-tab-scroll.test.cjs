const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const vm = require('node:vm');

test('feed tabs restore separate offsets before paint, including zero', () => {
  const source = fs.readFileSync('app/(student)/student/home/student-dashboard-feed-client.tsx', 'utf8');
  const ast = ts.createSourceFile('feed.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const hook = ast.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === 'useStudentFeedScroll');
  const refs = [];
  let refIndex = 0;
  let layoutEffects = [];
  const target = { scrollTop: 0, scrollTo({ top }) { this.scrollTop = top; } };
  const context = vm.createContext({
    Window: class {}, window: { innerWidth: 390 },
    useRef: value => refs[refIndex++] ?? (refs[refIndex - 1] = { current: value }),
    useState: value => [value, () => {}], useCallback: fn => fn,
    useLayoutEffect: fn => layoutEffects.push(fn), useEffect: () => {},
  });
  vm.runInContext(ts.transpileModule(hook.getText(ast), {
    compilerOptions: { target: ts.ScriptTarget.ES2022 },
  }).outputText, context);
  const positions = { current: { 'for-you': 640, 'my-university': 0 } };
  const render = tab => {
    refIndex = 0; layoutEffects = [];
    context.useStudentFeedScroll({
      activeFeedItems: [{}], activeFeedPage: {}, activeFeedTab: tab,
      feedRef: { current: { closest: () => target } },
      lastScrollTopRef: { current: 0 }, scrollByTabRef: positions, sessionReady: true,
    });
    layoutEffects.forEach(fn => fn());
  };
  render('for-you'); assert.equal(target.scrollTop, 640);
  render('my-university'); assert.equal(target.scrollTop, 0);
  positions.current['my-university'] = 220;
  render('for-you'); assert.equal(target.scrollTop, 640);
  render('my-university'); assert.equal(target.scrollTop, 220);
  assert.equal(positions.current['for-you'], 640);
});
