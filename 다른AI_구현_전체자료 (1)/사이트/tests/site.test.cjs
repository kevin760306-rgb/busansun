const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const html = fs.readFileSync('public/index.html', 'utf8');
assert(!/시연용|데모|demo-ribbon/.test(html), '제거 대상 문구가 남아 있습니다.');
assert(html.includes('비공식 예시 결과 · 실제 합격 증빙으로 사용할 수 없습니다.'));
assert(html.includes('<svg class="w-28 h-24 shrink-0" viewBox="0 0 120 100"'));
assert(!html.includes('admissions-example.jpg'));
assert(html.includes('https://go.pusan.ac.kr'));
assert(html.includes('content="noindex, nofollow"'));
const nodes = new Map();
for (const [, id] of html.matchAll(/\bid="([^"]+)"/g)) {
  const classes = new Set();
  nodes.set(id, {
    value: '', hidden: false, textContent: '', innerHTML: '', style: {},
    classList: {
      toggle(name, force) { const add = force === undefined ? !classes.has(name) : force; add ? classes.add(name) : classes.delete(name); return add; },
      add(name) { classes.add(name); }, remove(name) { classes.delete(name); }, contains(name) { return classes.has(name); },
    },
    focus() { this.focused = true; }, scrollIntoView() {},
  });
}
const node = id => { assert(nodes.has(id), `없는 DOM id: ${id}`); return nodes.get(id); };
node('lookupForm').reset = () => { node('input-exam-no').value = ''; node('input-birth').value = ''; node('exam-year').value = '2027'; };
const window = { location: { hash: '', pathname: '/' }, scrollTo() {}, addEventListener() {} };
const context = vm.createContext({ window, document: { getElementById: node, documentElement: { style: {} } }, history: { pushState(_, __, path) { window.location.hash = path.includes('#') ? path.slice(path.indexOf('#')) : ''; } } });
for (const match of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)) new vm.Script(match[1]).runInContext(context);
assert(node('view-portal').classList.contains('active'));
context.switchView('results');
assert.equal(window.location.hash, '#results');
assert(node('view-results').classList.contains('active'));
node('checkResult').onclick();
assert.equal(node('feedback').textContent, '수험번호를 숫자 8자리로 입력해 주세요.');
node('input-exam-no').value = '12345678';
node('input-birth').value = 'x';
node('checkResult').onclick();
assert.equal(node('feedback').textContent, '생년월일을 숫자 6자리로 입력해 주세요.');
node('input-birth').value = '000101';
node('checkResult').onclick();
assert(node('feedback').textContent.startsWith('일치하는 정보가 없습니다.'));
const allowed = html.match(/else if\(no!=='(\d+)'\|\|birth!=='(\d+)'/);
assert(allowed);
node('input-exam-no').value = allowed[1];
node('input-birth').value = allowed[2];
node('checkResult').onclick();
assert.equal(node('lookup').hidden, true);
assert.equal(node('outcome').hidden, false);
node('again').onclick();
assert.equal(node('lookup').hidden, false);
assert.equal(node('outcome').hidden, true);
assert.equal(node('input-exam-no').value, '');
context.switchView('guidelines');
context.selectCampus('yeonje');
assert(node('pdf-campus-subtitle').textContent.includes('연제캠퍼스'));
context.changePdfPage(1);
assert.equal(node('pdf-page-num').textContent, 2);
assert.equal(node('pdf-page-indicator').textContent, '2페이지 미리보기 · 원문 PDF 아님');
context.changePdfZoom(10);
assert.equal(node('pdf-zoom-text').textContent, '108%');
context.toggleMobileMenu();
assert(node('mobile-menu-drawer').classList.contains('flex'));
context.showInfoModal('안내', '내용');
assert.equal(node('modal-title').textContent, '안내');
assert(node('custom-modal').classList.contains('flex'));
context.closeModal();
assert(node('custom-modal').classList.contains('hidden'));
console.log('PASS: 문구 정리, 결과 안내, 화면 이동, 조회 검증·결과·초기화, 캠퍼스, PDF 제어, 메뉴·모달');
