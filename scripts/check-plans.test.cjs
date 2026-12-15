// Tests de check-plans.cjs. Se corren con "npm run test:hooks".
const { test, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { checkPlans } = require('./check-plans.cjs');

const PLAN = `# X: plan de pruebas

## Cobertura

| Condición | Destino |
| --------- | ------- |
| Válido    | 1.1     |
| Vacío     | 1.2     |

## Escenarios

### 1. Grupo

#### 1.1. Acceso válido

**Archivo:** \`tests/x/a.spec.ts\`
**Tag:** \`@smoke\`

**Pasos:**

1. Abrir con \`getCredentials()\`.
   - espera: algo.

## Casos descartados

| Escenario  | Motivo |
| ---------- | ------ |
| 1.2. Vacío | Motivo |
`;

const TEST = `test.describe('Grupo', () => {
  test('Acceso válido', { tag: '@smoke', annotation: { type: 'spec', description: 'specs/x.plan.md' } }, async () => {
    await test.step('Abrir con getCredentials().', async () => {});
  });
});
`;

const roots = [];
afterEach(() => roots.splice(0).forEach((r) => fs.rmSync(r, { recursive: true, force: true })));

function check(plan, code) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'check-plans-'));
  roots.push(root);
  fs.mkdirSync(path.join(root, 'specs'));
  fs.mkdirSync(path.join(root, 'tests/x'), { recursive: true });
  fs.writeFileSync(path.join(root, 'specs/x.plan.md'), plan);
  if (code) fs.writeFileSync(path.join(root, 'tests/x/a.spec.ts'), code);
  return checkPlans(root).join('\n');
}

test('acepta un plan y un test que coinciden', () => assert.equal(check(PLAN, TEST), ''));

for (const [name, plan, code, expected] of [
  ['tag distinto', PLAN, TEST.replace('@smoke', '@regression'), /tag "@regression"/],
  ['nombre distinto', PLAN, TEST.replace('Acceso válido', 'Otro'), /nombre "Otro"/],
  ['grupo distinto', PLAN, TEST.replace('Grupo', 'Otro'), /grupo "Otro"/],
  ['paso distinto', PLAN, TEST.replace('Abrir', 'Cerrar'), /paso 1/],
  ['escenario sin test', PLAN, '', /no tiene test/],
  ['test sin escenario', PLAN.replace('a.spec.ts', 'b.spec.ts'), TEST, /ningún plan/],
  ['plan sin cobertura', PLAN.replace('## Cobertura', '## Otra'), TEST, /falta la tabla/],
  ['cobertura sin destino', PLAN.replace('| 1.2     |', '|         |'), TEST, /no tiene destino/],
  ['destino inexistente', PLAN.replace('| 1.2     |', '| 1.9     |'), TEST, /1\.9, que no existe/],
]) {
  test(`detecta: ${name}`, () => assert.match(check(plan, code), expected));
}
