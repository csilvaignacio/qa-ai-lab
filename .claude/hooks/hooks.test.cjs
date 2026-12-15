// Tests de los hooks. Se corren con "npm run test:hooks".
// Envían a cada hook la entrada que le daría Claude Code; los comandos nunca se ejecutan.
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.resolve(__dirname, '../..');
const ALLOWED = 0;
const BLOCKED = 2;

// Directorio temporal propio: los registros de los hooks no se mezclan con los de las sesiones reales.
let tmp;
before(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-ai-lab-test-'));
});
after(() => fs.rmSync(tmp, { recursive: true, force: true }));

function runHook(hook, args, input, root = ROOT) {
  return spawnSync(process.execPath, [path.join(__dirname, hook), ...args], {
    input: JSON.stringify(input),
    env: { ...process.env, CLAUDE_PROJECT_DIR: root, TMPDIR: tmp, TEMP: tmp, TMP: tmp },
    encoding: 'utf8',
  });
}

function expectCommand(hook, args, command, status) {
  test(`${status === BLOCKED ? 'bloquea' : 'permite'}: ${command}`, () => {
    const result = runHook(hook, args, { tool_name: 'Bash', tool_input: { command } });
    assert.equal(result.status, status, result.stderr);
  });
}

function expectWrite(role, file_path, content, status) {
  test(`${role} ${status === BLOCKED ? 'no escribe' : 'escribe'} ${file_path}: ${content}`, () => {
    const result = runHook('guard.cjs', [role], {
      tool_name: 'Write',
      tool_input: { file_path, content },
    });
    assert.equal(result.status, status, result.stderr);
  });
}

const BASE_URL_COMMAND = `node -e "require('dotenv').config({ path: 'env-files/.env', quiet: true }); console.log(process.env.BASE_URL)"`;

describe('secrets-guard: comandos', () => {
  for (const command of [
    'cat env-files/.env',
    'cat env*/.e*',
    'cd env-f* && cat .e??',
    'cat {env-files,x}/.en[v]',
    'cat playwright/.a*/x',
    'grep -rn PASSWORD .',
    'grep -r PASSWORD',
    'echo $PASSWORD',
    'printenv',
    'git show HEAD~9:env-files/.env',
  ]) {
    expectCommand('secrets-guard.cjs', [], command, BLOCKED);
  }
  for (const command of [
    BASE_URL_COMMAND,
    'cat env-files/.env.example',
    'npx playwright-cli -s=planner state-load playwright/.auth/auth.json',
    'ls tests/**/*.ts',
    'cat .prettierrc*',
    'grep -rn getByRole pages tests',
    'npx playwright-cli -s=planner eval "() => [...document.querySelectorAll(\'.e*\')]"',
  ]) {
    expectCommand('secrets-guard.cjs', [], command, ALLOWED);
  }
});

describe('secrets-guard: archivos', () => {
  for (const [file_path, status] of [
    ['env-files/.env', BLOCKED],
    ['env-files/.env.qa', BLOCKED],
    ['playwright/.auth/auth.json', BLOCKED],
    ['env-files/.env.example', ALLOWED],
    ['pages/LoginPage.ts', ALLOWED],
  ]) {
    test(`Read ${file_path}`, () => {
      const result = runHook('secrets-guard.cjs', [], {
        tool_name: 'Read',
        tool_input: { file_path },
      });
      assert.equal(result.status, status, result.stderr);
    });
  }
});

describe('guard: comandos de los agentes que escriben', () => {
  for (const command of [
    'sed -i s/15000/90000/ playwright.config.ts',
    "sed -i 's/a/b/' specs/login.plan.md",
    `node -e "require('fs').writeFileSync('playwright.config.ts', '')"`,
    'git checkout HEAD~5 -- playwright.config.ts',
    'git diff --output=playwright.config.ts',
    'git commit -am x',
    'git push',
    'echo "await page.waitForTimeout(5000)" >> tests/login/x.spec.ts',
    'echo x>tests/a.ts',
    'echo "$(rm -rf tests)"',
    'npm run lint && rm -rf tests',
    'npm run lint\nrm -rf tests',
    'npm run lint:fix',
    'npm run lint -- --fix',
    'npx prettier --check . --write',
    'npx playwright-cli -s=healer state-save playwright.config.ts',
  ]) {
    expectCommand('guard.cjs', ['healer'], command, BLOCKED);
  }
  for (const command of [
    BASE_URL_COMMAND,
    'npx playwright-cli -s=healer state-load playwright/.auth/auth.json',
    'npx playwright-cli -s=healer eval "el => el.textContent" e12',
    'npx playwright-cli -s=healer find "Forgot your password?" | head -5',
    'PLAYWRIGHT_HTML_OPEN=never npx playwright test tests/login/x.spec.ts:7 --project=chromium --debug=cli',
    'npm run lint 2>&1 | tail -20; echo "EXIT $?"; npm run typecheck 2>&1',
    'npx playwright-cli -s=healer click e3 >/dev/null && git status --short',
    'git log --oneline -- specs/login.plan.md',
    'git show e0e3736^:specs/login.plan.md',
  ]) {
    expectCommand('guard.cjs', ['healer'], command, ALLOWED);
  }
});

describe('guard: comandos del reviewer', () => {
  for (const command of [
    'npm run lint:fix',
    'npm run format',
    'npx playwright test',
    'git stash',
    'npx playwright-cli open',
  ]) {
    expectCommand('guard.cjs', ['reviewer'], command, BLOCKED);
  }
  for (const command of [
    'git status && git diff HEAD',
    'npm run lint 2>&1; echo "---"; npm run typecheck 2>&1',
    'npm run check:plans',
  ]) {
    expectCommand('guard.cjs', ['reviewer'], command, ALLOWED);
  }
});

describe('guard: archivos', () => {
  expectWrite('planner', 'specs/pim.plan.md', '# PIM', ALLOWED);
  expectWrite('planner', 'tests/pim/x.spec.ts', 'x', BLOCKED);
  expectWrite('generator', 'fixtures/pom-fixture.ts', 'x', ALLOWED);
  expectWrite('healer', 'fixtures/pom-fixture.ts', 'x', BLOCKED);
  expectWrite('generator', 'playwright.config.ts', 'x', BLOCKED);
  expectWrite('generator', 'Playwright.Config.ts', 'x', BLOCKED);
  expectWrite('generator', '.claude/hooks/guard.cjs', 'x', BLOCKED);
  expectWrite('generator', 'scripts/check-plans.cjs', 'x', BLOCKED);
  expectWrite('generator', '../fuera.ts', 'x', BLOCKED);
  expectWrite('reviewer', 'tests/login/x.spec.ts', 'x', BLOCKED);
  expectWrite('generator', 'tests/a.spec.ts', 'await page.waitForTimeout(1);', BLOCKED);
  expectWrite('generator', 'tests/a.spec.ts', 'await page.goto("x");', BLOCKED);
  expectWrite('generator', 'pages/APage.ts', 'await this.page.goto(this.path);', ALLOWED);
  expectWrite('generator', 'tests/a.spec.ts', '// no usar waitForTimeout()', ALLOWED);
});

describe('verify-on-stop', () => {
  const unformatted = '# Plan\n* uno\n* dos\n';
  let project;

  before(() => {
    project = path.join(tmp, 'project');
    fs.mkdirSync(path.join(project, 'specs'), { recursive: true });
    fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(project, 'node_modules'), 'junction');
    fs.writeFileSync(path.join(project, 'specs/agente.plan.md'), unformatted);
    fs.writeFileSync(path.join(project, 'specs/persona.plan.md'), unformatted);
  });
  // Se quita primero el enlace, para que la limpieza nunca entre en el node_modules real.
  after(() => fs.unlinkSync(path.join(project, 'node_modules')));

  test('formatea solo lo que escribió el agente', () => {
    const agent = { session_id: 's1', agent_id: 'a1' };
    const write = {
      ...agent,
      tool_name: 'Write',
      tool_input: { file_path: 'specs/agente.plan.md', content: unformatted },
    };
    assert.equal(runHook('guard.cjs', ['planner'], write, project).status, ALLOWED);

    // Otro agente de la misma sesión no hereda el registro.
    const other = { session_id: 's1', agent_id: 'a2' };
    assert.equal(runHook('verify-on-stop.cjs', [], other, project).status, ALLOWED);
    const read = (name) => fs.readFileSync(path.join(project, 'specs', name), 'utf8');
    assert.equal(read('agente.plan.md'), unformatted);

    assert.equal(runHook('verify-on-stop.cjs', [], agent, project).status, ALLOWED);
    assert.match(read('agente.plan.md'), /^- uno$/m);
    assert.equal(read('persona.plan.md'), unformatted);
  });
});
