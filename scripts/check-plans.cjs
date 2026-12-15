// Comprueba que los planes de specs/ y los tests de tests/ digan lo mismo. Uso: npm run check:plans
// - Cada escenario tiene su test y cada test su escenario: mismo archivo, grupo, nombre, tag y pasos.
// - Cada fila de "Cobertura" termina en un escenario o en un caso descartado que existe.
// Un escenario sin test es un error: si todavía se está generando el módulo, es lo esperado.
const fs = require('fs');
const path = require('path');
const ts = require('typescript');

const withoutTicks = (text) => text.replace(/`/g, '').trim();
const normalize = (file) => file.split(path.sep).join('/');

// Filas de la tabla de una sección "## ", sin el encabezado ni el separador.
function tableRows(markdown, title) {
  const section = markdown.split(/^## /m).find((s) => s.split('\n')[0].trim() === title);
  if (section === undefined) return undefined;
  return section
    .split('\n')
    .filter((line) => line.trim().startsWith('|'))
    .slice(2)
    .map((line) =>
      line
        .trim()
        .replace(/^\||\|$/g, '')
        .split('|')
        .map((cell) => cell.trim())
    );
}

function parsePlan(markdown) {
  const scenarios = [];
  let group = '';
  let current;
  for (const line of markdown.split(/\r?\n/)) {
    let m;
    if (/^## /.test(line)) current = undefined;
    else if ((m = /^### \d+\.\s+(.+)/.exec(line))) group = withoutTicks(m[1]);
    else if ((m = /^#### (\d+\.\d+)\.\s+(.+)/.exec(line))) {
      current = { id: m[1], name: withoutTicks(m[2]), group, steps: [] };
      scenarios.push(current);
    } else if (!current) continue;
    else if ((m = /^\*\*Archivo:\*\*\s*`(.+)`/.exec(line))) current.file = m[1];
    else if ((m = /^\*\*Tag:\*\*\s*(.+)/.exec(line))) current.tag = withoutTicks(m[1]);
    else if ((m = /^\d+\.\s+(.+)/.exec(line))) current.steps.push(withoutTicks(m[1]));
  }
  const discarded = (tableRows(markdown, 'Casos descartados') || []).map((row) => row[0]);
  return { scenarios, discarded, coverage: tableRows(markdown, 'Cobertura') };
}

// Lee del código el describe, el nombre, el tag, el plan y los pasos de cada test.
function parseTests(code, file) {
  const source = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true);
  const tests = [];
  const text = (node) => (node && ts.isStringLiteralLike(node) ? node.text : undefined);
  const property = (node, name) =>
    node && ts.isObjectLiteralExpression(node)
      ? node.properties.find((p) => p.name && p.name.getText() === name)?.initializer
      : undefined;

  const visit = (node, group, current) => {
    if (ts.isCallExpression(node)) {
      const callee = node.expression.getText();
      const title = text(node.arguments[0]);
      if (callee === 'test.describe') group = title;
      else if (/^test(\.(fixme|skip|fail))?$/.test(callee) && title !== undefined) {
        const details = node.arguments[1];
        current = {
          group,
          name: title,
          tag: text(property(details, 'tag')) || 'ninguno',
          plan: text(property(property(details, 'annotation'), 'description')),
          steps: [],
        };
        tests.push(current);
      } else if (callee === 'test.step' && current) current.steps.push(title);
    }
    ts.forEachChild(node, (child) => visit(child, group, current));
  };
  visit(source, undefined, undefined);
  return tests;
}

function checkPlans(root) {
  const errors = [];
  const list = (dir, suffix) => {
    const base = path.join(root, dir);
    if (!fs.existsSync(base)) return [];
    return fs
      .readdirSync(base, { recursive: true })
      .map((f) => `${dir}/${normalize(f)}`)
      .filter((f) => f.endsWith(suffix));
  };
  const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
  const planned = new Map(); // archivo de test -> plan que lo describe

  for (const plan of list('specs', '.plan.md')) {
    const { scenarios, discarded, coverage } = parsePlan(read(plan));
    const fail = (message) => errors.push(`${plan}: ${message}`);

    const ids = scenarios.map((s) => s.id).concat(discarded.map((d) => /^\d+\.\d+/.exec(d)?.[0]));
    for (const id of new Set(ids.filter((v, i) => v && ids.indexOf(v) !== i))) {
      fail(`el número ${id} está repetido entre escenarios y casos descartados.`);
    }

    if (!coverage || !coverage.length) fail('falta la tabla "Cobertura".');
    for (const row of coverage || []) {
      const targets = row[row.length - 1].match(/\d+\.\d+/g);
      if (!targets) fail(`Cobertura: "${row[0]}" no tiene destino.`);
      for (const id of targets || []) {
        if (!ids.includes(id)) fail(`Cobertura: "${row[0]}" apunta a ${id}, que no existe.`);
      }
    }

    for (const scenario of scenarios) {
      const where = `escenario ${scenario.id}`;
      if (!scenario.file || !scenario.tag || !scenario.steps.length) {
        fail(`${where}: falta Archivo, Tag o Pasos.`);
        continue;
      }
      planned.set(scenario.file, plan);
      if (!fs.existsSync(path.join(root, scenario.file))) {
        fail(`${where}: no tiene test (${scenario.file}).`);
        continue;
      }
      const tests = parseTests(read(scenario.file), scenario.file);
      if (tests.length !== 1) {
        errors.push(`${scenario.file}: tiene ${tests.length} tests y debe tener uno.`);
        continue;
      }
      const [found] = tests;
      const expected = { ...scenario, plan };
      for (const [key, label] of [
        ['group', 'grupo'],
        ['name', 'nombre'],
        ['tag', 'tag'],
        ['plan', 'annotation'],
      ]) {
        if (found[key] !== expected[key]) {
          errors.push(
            `${scenario.file}: ${label} "${found[key]}" no coincide con "${expected[key]}" (${where}).`
          );
        }
      }
      const length = Math.max(found.steps.length, scenario.steps.length);
      for (let i = 0; i < length; i++) {
        if (found.steps[i] !== scenario.steps[i]) {
          errors.push(
            `${scenario.file}: el paso ${i + 1} es "${found.steps[i]}" y el plan dice "${scenario.steps[i]}" (${where}).`
          );
        }
      }
    }
  }

  for (const file of list('tests', '.spec.ts')) {
    if (!planned.has(file)) errors.push(`${file}: ningún plan de specs/ tiene este escenario.`);
  }
  return errors;
}

module.exports = { checkPlans };

if (require.main === module) {
  const errors = checkPlans(path.resolve(__dirname, '..'));
  if (errors.length) {
    console.error(`Los planes y los tests no coinciden:\n- ${errors.join('\n- ')}`);
    process.exit(1);
  }
  console.log('Los planes y los tests coinciden.');
}
