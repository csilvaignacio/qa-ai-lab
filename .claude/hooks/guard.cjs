// Hook PreToolUse para los agentes de Playwright.
// Uso: node .claude/hooks/guard.cjs <planner|generator|healer>
// Bloquea (exit 2) la escritura de archivos protegidos y de patrones prohibidos por las convenciones,
// y los comandos de shell que modifican archivos protegidos (sed -i, >, rm, mv, cp...).
// El mensaje de stderr le llega al agente, que corrige y reintenta.
const path = require('path');

const role = process.argv[2] || 'generator';

// Archivos que ningún agente modifica.
const PROTECTED = [
  'playwright.config.ts',
  'tests/global.setup.ts',
  'package.json',
  'package-lock.json',
  'tsconfig.json',
  'eslint.config.mjs',
  '.gitignore',
  '.prettierignore',
  '.prettierrc.json',
  'tests/seed.spec.ts',
  'utils/credentials.ts',
  'env-files/',
  'playwright/.auth/',
  '.claude/',
  '.github/',
];
// El generator registra Page Objects en pom-fixture.ts; el healer no toca fixtures.
const PROTECTED_BY_ROLE = {
  generator: ['fixtures/hooks-fixture.ts'],
  healer: ['fixtures/'],
};

// [patrón, regla que rompe, solo en archivos de tests/]
const FORBIDDEN = [
  [/\bwaitForTimeout\s*\(/, 'Esperas: no uses waitForTimeout; usa una aserción web-first.'],
  [
    /\bwaitForSelector\s*\(/,
    'Esperas: no uses waitForSelector; usa await expect(locator).toBeVisible().',
  ],
  [/\bwaitForLoadState\s*\(/, 'Esperas: no uses waitForLoadState; usa una aserción web-first.'],
  [/\bwaitForURL\s*\(/, 'Esperas: no uses waitForURL; usa await expect(page).toHaveURL(...).'],
  [/networkidle/, 'Esperas: no uses networkidle.'],
  [/\bsetTimeout\s*\(/, 'Esperas: no uses setTimeout ni esperas manuales.'],
  [/\btest\.(setTimeout|slow)\s*\(/, 'Esperas: no subas timeouts para tapar lentitud.'],
  [
    /\bforce\s*:\s*true/,
    'Esperas: no uses { force: true }; espera el estado correcto del elemento.',
  ],
  [
    /expect\s*\(\s*await\b/,
    'Esperas: no afirmes sobre un valor ya leído; usa una aserción web-first (toHaveText, toBeVisible, toHaveCount...).',
  ],
  [
    /\.(isVisible|isEnabled|count)\s*\(\s*\)/,
    'Esperas: isVisible(), isEnabled() y count() no esperan; usa aserciones web-first.',
  ],
  [
    /\.locator\s*\(/,
    'Selectores: no uses locator() con CSS o XPath; usa getByRole, getByLabel, getByPlaceholder, getByText o getByTestId.',
  ],
  [/\bpage\.\$\$?\s*\(/, 'Selectores: no uses page.$ ni page.$$.'],
  [
    /\.(nth|first|last)\s*\(/,
    'Selectores: no selecciones por posición; acota con un contenedor y .filter().',
  ],
  [
    /\bdescribe\.serial\b|mode\s*:\s*['"]serial['"]/,
    'Aislamiento: los tests no pueden correr en serie.',
  ],
  [/\b(test|describe)\.only\s*\(/, 'Aislamiento: no dejes test.only ni describe.only.'],
  [/\bpage\.pause\s*\(/, 'Aislamiento: no dejes page.pause().'],
  [
    /\bpage\.goto\s*\(/,
    'Arquitectura: en los tests se navega con el goto() del Page Object.',
    true,
  ],
];

function readStdin() {
  try {
    return JSON.parse(require('fs').readFileSync(0, 'utf8'));
  } catch {
    return {};
  }
}

function relativePath(file) {
  const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
  const abs = path.resolve(root, file);
  return path.relative(root, abs).split(path.sep).join('/');
}

function newText(input) {
  if (typeof input.content === 'string') return input.content; // Write
  if (typeof input.new_string === 'string') return input.new_string; // Edit
  if (Array.isArray(input.edits)) return input.edits.map((e) => e.new_string || '').join('\n'); // MultiEdit
  return '';
}

// Quita comentarios para no bloquear un "// no usar waitForTimeout".
function stripComments(code) {
  return code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
}

function block(reason) {
  process.stderr.write(`Bloqueado por el hook de convenciones.\n${reason}\n`);
  process.exit(2);
}

// Registro de cada decisión en un archivo temporal, fuera del repo, para comprobar que el hook se ejecuta.
let rel = '-';
process.on('exit', (code) => {
  const line = `${new Date().toISOString()} ${role} ${code === 2 ? 'BLOQUEADO' : 'permitido'} ${rel}\n`;
  try {
    require('fs').appendFileSync(path.join(require('os').tmpdir(), 'qa-ai-lab-hooks.log'), line);
  } catch {
    /* el registro nunca debe frenar al agente */
  }
});

// Comandos de shell que escriben, mueven o borran archivos. Las redirecciones a /dev/null y 2>&1 no cuentan.
const WRITE_COMMAND =
  /(>|\btee\b|\bsed\s+-i|\bperl\s+-i|\b(rm|mv|cp|del|touch)\b|Set-Content|Add-Content|Out-File|Remove-Item|Move-Item|Copy-Item|New-Item)/i;

const stdin = readStdin();
const input = stdin.tool_input || {};

if (stdin.tool_name === 'Bash' || stdin.tool_name === 'PowerShell') {
  const command = (input.command || '').replace(/\d?>&\d|\d?>\s*(\/dev\/null|\$null|nul)\b/gi, '');
  rel = `$ ${command.slice(0, 100)}`;
  const protectedPaths = PROTECTED.concat(PROTECTED_BY_ROLE[role] || []);
  const target = protectedPaths.find((p) => command.includes(p));
  if (WRITE_COMMAND.test(command) && target) {
    block(
      `El comando modifica ${target}, que está protegido para el agente ${role}. Edita solo con Edit o Write y nunca toques archivos protegidos.`
    );
  }
  process.exit(0);
}

const file = input.file_path;
if (!file) process.exit(0);
rel = relativePath(file);

if (rel.startsWith('..')) block(`El archivo ${rel} está fuera del proyecto.`);

// El planner solo escribe planes.
if (role === 'planner' && !rel.startsWith('specs/')) {
  block(`El planner solo escribe en specs/; ${rel} lo crea el generator a partir del plan.`);
}

const protectedPaths = PROTECTED.concat(PROTECTED_BY_ROLE[role] || []);
const hit = protectedPaths.find((p) => (p.endsWith('/') ? rel.startsWith(p) : rel === p));
if (hit) {
  block(
    `El archivo ${rel} está protegido para el agente ${role}. No lo modifiques: reporta el problema.`
  );
}

if (!/\.ts$/.test(rel)) process.exit(0);

const code = stripComments(newText(input));
const isTest = rel.startsWith('tests/');
const violations = FORBIDDEN.filter(
  ([re, , testsOnly]) => (!testsOnly || isTest) && re.test(code)
).map(([, rule]) => `- ${rule}`);

if (violations.length) block(`${rel} rompe estas reglas:\n${violations.join('\n')}`);
process.exit(0);
