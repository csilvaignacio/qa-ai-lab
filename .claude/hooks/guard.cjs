// Hook PreToolUse para los agentes de Playwright.
// Uso: node .claude/hooks/guard.cjs <planner|generator|healer|reviewer>
// Bloquea (exit 2) la escritura de archivos protegidos y de patrones prohibidos por las convenciones,
// y todo comando de shell que no esté en la lista de permitidos: así los agentes solo escriben con Edit y Write.
// El mensaje de stderr le llega al agente, que corrige y reintenta.
const path = require('path');
const { parse } = require('./shell.cjs');
const { recordWrite } = require('./written-files.cjs');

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
  'utils/credentials.ts',
  'env-files/',
  'playwright/.auth/',
  '.claude/',
  '.github/',
  'scripts/',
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

// Anota el archivo para que verify-on-stop.cjs revise solo lo que escribió este agente.
function allowWrite() {
  recordWrite(stdin, rel);
  process.exit(0);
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

// Órdenes de shell permitidas. Cada parte de un comando compuesto tiene que coincidir con una.
const READ_COMMANDS = [
  /^(cat|head|tail|ls|wc|diff|grep|echo|pwd|sleep|true|cd)(\s|$)/,
  /^sed -n ['"]?[\d,$]+p['"]?(\s+[^-\s]\S*)*$/,
  /^git (status|diff|log|show|ls-files|grep)(\s|$)(?!(.*\s)?(--output|--ext-diff|--open-files-in-pager|-O))/,
  /^npm run (-s |--silent )?(lint|typecheck|format:check|check:plans)$/,
  /^npx prettier (--check|-c)\s(?!(.*\s)?(--write|-w)(\s|$))/,
];
const BROWSER_COMMANDS = [
  /^npx playwright-cli(\s|$)/,
  /^(PLAYWRIGHT_HTML_OPEN=never )?npx playwright test(\s|$)/,
  /^node -e "require\('dotenv'\)\.config\(\{ path: 'env-files\/\.env', quiet: true \}\); console\.log\(process\.env\.BASE_URL\)"$/,
];
const ALLOWED_COMMANDS =
  role === 'reviewer' ? READ_COMMANDS : READ_COMMANDS.concat(BROWSER_COMMANDS);

function checkCommand(command, protectedPaths) {
  const { segments, unsafe } = parse(command);
  const hint =
    role === 'reviewer'
      ? 'El reviewer solo lee: cat, grep, git status/diff/log/show y npm run lint, typecheck, format:check y check:plans.'
      : 'Escribe cada orden completa, sin variables, bucles ni $(...), y edita archivos solo con Edit o Write. ' +
        'Permitidos: playwright-cli, playwright test, npm run lint/typecheck/format:check/check:plans, ' +
        'git status/diff/log/show/ls-files/grep, cat, head, tail, ls, grep y diff.';
  if (unsafe) return `El comando tiene ${unsafe}. ${hint}`;
  const denied = segments.find((s) => !ALLOWED_COMMANDS.some((re) => re.test(s)));
  if (denied) {
    return `La orden "${denied.slice(0, 80)}" no está permitida para el agente ${role}. ${hint}`;
  }
  // playwright-cli puede guardar capturas, estados y código en la ruta que se le indique.
  const overwrites = segments.some(
    (s) =>
      /^npx playwright-cli\s/.test(s) &&
      !/ state-load playwright\/\.auth\/auth\.json$/.test(s) &&
      protectedPaths.some((p) => s.includes(p))
  );
  return overwrites ? `playwright-cli no puede usar rutas protegidas. ${hint}` : undefined;
}

const stdin = readStdin();
const input = stdin.tool_input || {};

if (stdin.tool_name === 'Bash' || stdin.tool_name === 'PowerShell') {
  const command = input.command || '';
  rel = `$ ${command.replace(/\s+/g, ' ').slice(0, 100)}`;
  const reason = checkCommand(command, PROTECTED.concat(PROTECTED_BY_ROLE[role] || []));
  if (reason) block(reason);
  process.exit(0);
}

const file = input.file_path;
if (!file) process.exit(0);
rel = relativePath(file);

if (rel.startsWith('..') || path.isAbsolute(rel)) {
  block(`El archivo ${rel} está fuera del proyecto.`);
}

if (role === 'reviewer') block('El reviewer no modifica archivos: reporta el hallazgo.');

// El planner solo escribe planes.
if (role === 'planner' && !rel.startsWith('specs/')) {
  block(`El planner solo escribe en specs/; ${rel} lo crea el generator a partir del plan.`);
}

const protectedPaths = PROTECTED.concat(PROTECTED_BY_ROLE[role] || []);
// Sin distinguir mayúsculas: en Windows y macOS, Package.json y package.json son el mismo archivo.
const lowerRel = rel.toLowerCase();
const hit = protectedPaths.find((p) => (p.endsWith('/') ? lowerRel.startsWith(p) : lowerRel === p));
if (hit) {
  block(
    `El archivo ${rel} está protegido para el agente ${role}. No lo modifiques: reporta el problema.`
  );
}

if (!/\.ts$/.test(rel)) allowWrite();

const code = stripComments(newText(input));
const isTest = rel.startsWith('tests/');
const violations = FORBIDDEN.filter(
  ([re, , testsOnly]) => (!testsOnly || isTest) && re.test(code)
).map(([, rule]) => `- ${rule}`);

if (violations.length) block(`${rel} rompe estas reglas:\n${violations.join('\n')}`);
allowWrite();
