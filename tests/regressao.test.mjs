// tests/regressao.test.mjs  -  rode na raiz do repositorio:  node --test tests/regressao.test.mjs
// Sem dependencias novas: usa apenas node:test e os proprios modulos do projeto.
// Convencao: teste que FALHA hoje = defeito confirmado; teste que PASSA hoje = controle (protege o que ja esta certo).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const V = require(path.join(ROOT, 'scripts/validate.js'));
const G = require(path.join(ROOT, 'scripts/generate-library.js'));
const CJS_SLUG = require(path.join(ROOT, 'scripts/slugify.js'));
const web = (f) => import(pathToFileURL(path.join(ROOT, 'web/src/utils', f)).href);

const { createBookMetricRecord } = await web('libraryMetrics.js');
const { sortLibraryBooks, LIBRARY_SORT } = await web('librarySorting.js');
const { createLibraryFilterOptions, filterLibraryBooks } = await web('libraryFilters.js');
const { parseLibraryUrlState, createLibrarySearchParams } = await web('libraryUrlState.js');
const { slugify: webSlugify } = await web('slugify.js');
const { createBookFormOutput } = await web('bookForm.js');
const { createStrikeFormOutput } = await web('strikeForm.js');

// ---------- ajudantes ----------
const livro = (slug, over = {}) => createBookMetricRecord({ slug, path: `data/books/${slug}.json`,
  data: { title: slug, author: 'A', totalPages: 100, currentPage: 10, status: 'reading', category: 'c', ...over } }, []);
const autores = (books) => createLibraryFilterOptions(books).find((g) => g.id === 'authors').options;

function raizTemporaria({ books = {}, strikes = {} } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'rpe-'));
  for (const d of ['schemas', 'examples']) fs.cpSync(path.join(ROOT, d), path.join(root, d), { recursive: true });
  const put = (rel, obj) => { const p = path.join(root, 'data', rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, JSON.stringify(obj)); };
  put('categories/fantasy.json', { name: 'fantasy', slug: 'fantasy' });
  for (const [s, d] of Object.entries(books)) put(`books/${s}.json`, d);
  for (const [r, d] of Object.entries(strikes)) put(`strikes/${r}`, d);
  fs.mkdirSync(path.join(root, 'data/strikes'), { recursive: true });
  return root;
}
const LIVRO = (o = {}) => ({ title: 'Livro Um', author: 'A', totalPages: 300, currentPage: 100, status: 'reading', category: 'fantasy', startDate: '2026-01-01', ...o });
const SESSAO = (date, a, b) => ({ book: 'livro-um', date, startPage: a, endPage: b, pagesRead: b - a });

// ---------- defeitos (devem falhar hoje) ----------
test('01 ordenar por titulo coloca "Árvore" e "Ética" antes de "Zebra" (pt-BR)', () => {
  const books = ['Zebra', 'Árvore', 'Ética', 'Banana'].map((t, i) => livro(`b${i}`, { title: t }));
  assert.deepEqual(sortLibraryBooks(books, LIBRARY_SORT.TITLE_ASC).map((b) => b.metrics.title), ['Árvore', 'Banana', 'Ética', 'Zebra']);
});
test('02 opcoes do filtro "Autor" seguem a ordem alfabetica do portugues', () => {
  const books = ['Álvaro', 'Zélia', 'Beto'].map((a, i) => livro(`b${i}`, { author: a }));
  assert.deepEqual(autores(books).map((o) => o.label), ['Álvaro', 'Beto', 'Zélia']);
});
test('03 livro com dois autores (o schema permite virgula) aparece no filtro de cada um', () => {
  const books = [livro('a', { author: 'Neil Gaiman, Terry Pratchett' }), livro('b', { author: 'Terry Pratchett' })];
  assert.deepEqual(filterLibraryBooks(books, { authors: ['Terry Pratchett'] }).map((b) => b.slug).sort(), ['a', 'b']);
});
test('04 "Ana Souza" e "ana souza" sao uma opcao so', () => {
  assert.equal(autores([livro('a', { author: 'Ana Souza' }), livro('b', { author: 'ana souza' })]).length, 1);
});
test('05 titulos diferentes ("C++" e "C#") nao viram o mesmo slug', () => {
  const s = (t) => { try { return webSlugify(t); } catch { return null; } };
  assert.notEqual(s('C++'), s('C#'));
});
test('06 titulo em escrita nao latina nao quebra a geracao de slug', () => {
  assert.doesNotThrow(() => webSlugify('日本語のタイトル'));
});
test('07 o validador relata TODAS as sobreposicoes de paginas, nao so a primeira', () => {
  const root = raizTemporaria({ books: { 'livro-um': LIVRO() }, strikes: {
    'livro-um/2026-02-01.json': SESSAO('2026-02-01', 0, 100), 'livro-um/2026-02-02.json': SESSAO('2026-02-02', 10, 20), 'livro-um/2026-02-03.json': SESSAO('2026-02-03', 30, 40) } });
  assert.equal(V.validateProject(root).errors.filter((e) => e.includes('overlaps')).length, 2);
});
test('08 [Q3: reread explicito] reler paginas ja lidas com reread: true nao invalida o repositorio', () => {
  const root = raizTemporaria({ books: { 'livro-um': LIVRO() }, strikes: {
    'livro-um/2026-02-01.json': SESSAO('2026-02-01', 0, 50),
    'livro-um/2026-02-05.json': { ...SESSAO('2026-02-05', 30, 60), reread: true } } });
  assert.equal(V.validateProject(root).ok, true);
});
test('09 mensagens de erro usam caminhos relativos a raiz que foi validada', () => {
  const r = V.validateProject(raizTemporaria({ books: { 'livro-um': LIVRO({ currentPage: 999 }) } }));
  assert.ok(r.errors.some((e) => e.startsWith('data/books/')), r.errors.join(' | '));
});
test('10 palavra-chave ao lado de $ref nao e ignorada em silencio', () => {
  assert.ok(V.validateJsonSchema(3, { $defs: { n: { type: 'integer' } }, $ref: '#/$defs/n', minimum: 5 }, 'x').length > 0);
});
test('11 o schema recusa coverUrl que nao seja http(s)', () => {
  assert.equal(V.validateProject(raizTemporaria({ books: { 'livro-um': LIVRO({ coverUrl: 'javascript:alert(1)' }) } })).ok, false);
});
test('12 o carregador do site pode ser importado fora do Vite (parte pura testavel)', async () => {
  await assert.doesNotReject(() => web('libraryLoader.js'));
});
test('13 o site mostra os mesmos avisos de coerencia que o validador (dados reais do repositorio)', async (t) => {
  const vitePath = path.join(ROOT, 'web/node_modules/vite/dist/node/index.js');
  if (!fs.existsSync(vitePath)) return t.skip('rode npm ci em web/');
  const { createServer } = await import(pathToFileURL(vitePath).href);
  const vite = await createServer({ root: path.join(ROOT, 'web'), server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
  try {
    const loader = await vite.ssrLoadModule('/src/utils/libraryLoader.js');
    const metrics = await vite.ssrLoadModule('/src/utils/libraryMetrics.js');
    const st = loader.loadLibraryData();
    const noSite = [...st.data.warnings, ...metrics.createLibraryMetrics(st.data).warnings].length;
    const noCli = V.validateProject(ROOT).warnings.length;
    assert.equal(noSite >= noCli, true, `site: ${noSite} aviso(s); validador: ${noCli}`);
  } finally { await vite.close(); }
});
test('14 as insignias do README batem com as versoes do package.json', () => {
  const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'web/package.json'), 'utf8'));
  const major = (v) => String(v).replace(/^\D*/, '').split('.')[0];
  assert.equal(readme.match(/badge\/React-(\d+)/)[1], major(pkg.dependencies.react));
  assert.equal(readme.match(/badge\/Vite-(\d+)/)[1], major(pkg.devDependencies.vite));
});

// ---------- controles (devem passar hoje e continuar passando) ----------
test('15 [controle] slugify do script (CommonJS) e do site (ESM) concordam em 5.000 entradas', () => {
  const alfabeto = 'abcXYZ019 -_:;,.!?áéíóúãõçñÁÉÇ日本😀+#&\'"()/\\\t';
  let seed = 7; const rnd = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
  const r = (fn, s) => { try { return fn(s); } catch { return 'ERRO'; } };
  for (let i = 0; i < 5000; i++) {
    let s = ''; for (let k = 0, n = 1 + Math.floor(rnd() * 12); k < n; k++) s += alfabeto[Math.floor(rnd() * alfabeto.length)];
    assert.equal(r(webSlugify, s), r(CJS_SLUG.slugify, s), JSON.stringify(s));
  }
});
test('16 [controle] JSON que o formulario aceita sempre passa no schema (3.000 variacoes)', () => {
  const schema = (n) => JSON.parse(fs.readFileSync(path.join(ROOT, 'schemas', `${n}.schema.json`), 'utf8'));
  const num = ['0', '1', '412', '-1', '3.5', 'abc', ''], data = ['', '2026-01-01', '2026-02-30', '01/01/2026'];
  let seed = 3; const pick = (a) => a[Math.floor(((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296) * a.length)];
  for (let i = 0; i < 3000; i++) {
    const b = createBookFormOutput({ title: pick(['Dune', '', 'Ética']), author: 'A', totalPages: pick(num), currentPage: pick(num), status: pick(['reading', 'x']), category: pick(['fantasy', 'A b']), genres: '', language: '', startDate: pick(data), endDate: pick(data), isbn: '', publisher: '', year: pick(num), notes: '', tags: '', coverUrl: '' });
    if (b.isValid) assert.deepEqual(V.validateJsonSchema(b.data, schema('book'), 'b'), []);
    const s = createStrikeFormOutput({ book: 'dune', date: pick(data), startPage: pick(num), endPage: pick(num), chapter: '', duration: pick(num), notes: '', mood: '', sequence: '1' });
    if (s.isValid) assert.deepEqual(V.validateJsonSchema(s.data, schema('strike'), 's'), []);
  }
});
test('17 [controle] gerar o indice duas vezes da o mesmo resultado e generatedAt vem das datas', () => {
  const root = raizTemporaria({ books: { 'livro-um': LIVRO() }, strikes: { 'livro-um/2026-02-01.json': SESSAO('2026-02-01', 0, 50) } });
  assert.deepEqual(G.buildLibrary(root), G.buildLibrary(root));
  assert.equal(G.buildLibrary(root).generatedAt, '2026-02-01T00:00:00Z');
});
test('18 [controle] a URL da biblioteca descarta parametros desconhecidos e colapsa duplicados', () => {
  assert.equal(createLibrarySearchParams(parseLibraryUrlState('sort=zzz&status=reading&status=reading&utm_source=x')).toString(), 'status=reading');
});
test('19 [controle] o validador recusa endPage maior que totalPages e pagesRead inconsistente', () => {
  const root = raizTemporaria({ books: { 'livro-um': LIVRO() }, strikes: {
    'livro-um/2026-02-01.json': SESSAO('2026-02-01', 0, 9999), 'livro-um/2026-02-02.json': { ...SESSAO('2026-02-02', 9999, 10010), pagesRead: 1 } } });
  const e = V.validateProject(root).errors.join('\n');
  assert.match(e, /endPage must be <= totalPages/); assert.match(e, /pagesRead must equal/);
});
test('20 [controle] sessao posterior ao currentPage gera aviso (nao erro) no validador', () => {
  const root = raizTemporaria({ books: { 'livro-um': LIVRO({ currentPage: 10 }) }, strikes: { 'livro-um/2026-02-01.json': SESSAO('2026-02-01', 0, 50) } });
  const r = V.validateProject(root);
  assert.equal(r.ok, true); assert.ok(r.warnings.some((w) => w.code === 'strike-end-after-current-page'));
});
