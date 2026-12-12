// Hook PreToolUse de la sesión principal y de todos los agentes (registrado en .claude/settings.json).
// Bloquea (exit 2) el acceso a credenciales y a la sesión guardada:
// - Read, Edit, Write y Grep sobre env-files/ (salvo .env.example) o playwright/.auth/.
//   Cubre los .env.<ENV_NAME> que las reglas "deny" no pueden listar sin bloquear también .env.example.
// - Comandos de Bash y PowerShell que leen esos archivos, cargan dotenv o muestran variables de credenciales.
const fs = require('fs');
const os = require('os');
const path = require('path');

// Únicos comandos de shell permitidos que tocan archivos sensibles. Se comparan con espacios normalizados.
const ALLOWED_COMMANDS = [
  // Imprime solo BASE_URL.
  /^node -e "require\('dotenv'\)\.config\(\{ path: 'env-files\/\.env', quiet: true \}\); console\.log\(process\.env\.BASE_URL\)"$/,
  // Carga la sesión en el navegador de la CLI sin mostrar su contenido.
  /^npx playwright-cli( -s=[\w-]+)? state-load playwright\/\.auth\/auth\.json$/,
];

// [patrón, motivo]. Se evalúan sobre el comando sin las menciones a .env.example.
const SENSITIVE_COMMAND = [
  [/env-files/i, 'env-files/ tiene las credenciales; solo se puede leer env-files/.env.example.'],
  [/(?<![\w$])\.env\b/i, 'los archivos .env tienen las credenciales.'],
  [
    /dotenv/i,
    'cargar dotenv puede imprimir las credenciales; para la URL base usa el comando de BASE_URL.',
  ],
  [
    /(process\.env\.|\$env:|\$\{?|%)(USER_NAME|PASSWORD)\b/i,
    'no se leen las variables de credenciales; en el código se usa getCredentials().',
  ],
  [
    /\b(printenv|Get-ChildItem\s+env:|gci\s+env:|ls\s+env:)/i,
    'listar variables de entorno puede mostrar credenciales.',
  ],
  [/\.auth[\\/]|auth\.json/i, 'playwright/.auth/ tiene la sesión; solo se carga con state-load.'],
];

function sensitivePath(p) {
  const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
  const rel = path.relative(root, path.resolve(root, p)).split(path.sep).join('/');
  if (rel === 'env-files' || (rel.startsWith('env-files/') && rel !== 'env-files/.env.example')) {
    return 'env-files/ tiene las credenciales; solo se puede leer env-files/.env.example.';
  }
  if (rel === 'playwright/.auth' || rel.startsWith('playwright/.auth/')) {
    return 'playwright/.auth/ tiene la sesión guardada.';
  }
  return undefined;
}

function check(tool, input) {
  if (tool === 'Bash' || tool === 'PowerShell') {
    const command = (input.command || '').trim().replace(/\s+/g, ' ');
    if (ALLOWED_COMMANDS.some((re) => re.test(command))) return [command, undefined];
    const scanned = command.replace(/env-files[\\/]\.env\.example/gi, '');
    const hit = SENSITIVE_COMMAND.find(([re]) => re.test(scanned));
    return [command, hit && hit[1]];
  }
  const target = input.file_path || input.path || '';
  const reason = target ? sensitivePath(target) : undefined;
  // Grep con un glob que apunte a los archivos sensibles.
  const globHit = /env-files|\.env(?!\.example)\b|\.auth/i.test(input.glob || '')
    ? 'el glob apunta a archivos con credenciales o sesión.'
    : undefined;
  return [`${target} ${input.glob || ''}`.trim(), reason || globHit];
}

let raw = '';
process.stdin.on('data', (chunk) => (raw += chunk));
process.stdin.on('end', () => {
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    process.exit(0);
  }
  const tool = data.tool_name || 'Bash';
  const [subject, reason] = check(tool, data.tool_input || {});

  try {
    const line = `${new Date().toISOString()} secrets ${reason ? 'BLOQUEADO' : 'permitido'} ${tool} ${subject.slice(0, 120)}\n`;
    fs.appendFileSync(path.join(os.tmpdir(), 'qa-ai-lab-hooks.log'), line);
  } catch {
    // El log es opcional.
  }

  if (reason) {
    process.stderr.write(
      `Bloqueado por .claude/hooks/secrets-guard.cjs: ${reason}\n` +
        'Comandos permitidos: el de BASE_URL de la skill playwright-cli-session y ' +
        '"npx playwright-cli -s=<sesión> state-load playwright/.auth/auth.json".\n'
    );
    process.exit(2);
  }
  process.exit(0);
});
