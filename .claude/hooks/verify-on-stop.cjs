// Hook Stop de los agentes que escriben archivos (planner, generator y healer).
// Antes de que el agente termine: formatea con Prettier los archivos que escribió (también los planes de specs/)
// y corre ESLint y tsc sobre los .ts. No toca los archivos que la persona tenga a medio editar.
// Si hay errores en esos archivos, bloquea el cierre (exit 2) y le devuelve los errores al agente.
// Corta después de MAX_RETRIES bloqueos para no dejar al agente en un bucle.
const { execSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { agentKey, writtenFiles, clearWrites } = require('./written-files.cjs');

const MAX_RETRIES = 3;
const CODE_DIRS = /^(tests|pages|fixtures|utils|data|specs)\//;

function run(cmd) {
  try {
    return { ok: true, out: execSync(cmd, { encoding: 'utf8', stdio: 'pipe' }) };
  } catch (e) {
    return { ok: false, out: `${e.stdout || ''}${e.stderr || ''}` };
  }
}

let input = {};
try {
  input = JSON.parse(fs.readFileSync(0, 'utf8'));
} catch {
  /* sin entrada: se usan valores por defecto */
}

process.chdir(process.env.CLAUDE_PROJECT_DIR || process.cwd());

// Solo los archivos que escribió este agente, según el registro de guard.cjs.
const changed = writtenFiles(input).filter((f) => CODE_DIRS.test(f) && fs.existsSync(f));

if (changed.length === 0) process.exit(0);

const quoted = changed.map((f) => `"${f}"`).join(' ');
run(`npx --no-install prettier --write ${quoted}`);

const problems = [];
const tsFiles = changed.filter((f) => f.endsWith('.ts'));
if (tsFiles.length) {
  const lint = run(
    `npx --no-install eslint --max-warnings 0 ${tsFiles.map((f) => `"${f}"`).join(' ')}`
  );
  if (!lint.ok) problems.push(`ESLint:\n${lint.out.trim()}`);
}

// tsc revisa todo el proyecto; solo cuentan los errores de los archivos cambiados.
const tsc = tsFiles.length ? run('npx --no-install tsc --noEmit') : { ok: true };
if (!tsc.ok) {
  const own = tsc.out
    .split('\n')
    .filter((l) => changed.some((f) => l.replace(/\\/g, '/').startsWith(f)));
  if (own.length) problems.push(`TypeScript:\n${own.join('\n')}`);
}

const counterFile = path.join(os.tmpdir(), `qa-ai-lab-stop-${agentKey(input)}.txt`);
if (problems.length === 0) {
  fs.rmSync(counterFile, { force: true });
  clearWrites(input);
  process.exit(0);
}

const attempts = Number(fs.existsSync(counterFile) ? fs.readFileSync(counterFile, 'utf8') : 0) + 1;
if (attempts > MAX_RETRIES) {
  fs.rmSync(counterFile, { force: true });
  clearWrites(input);
  process.stderr.write(
    `Quedan errores tras ${MAX_RETRIES} intentos; se permite terminar. Repórtalos.\n`
  );
  process.exit(0);
}
fs.writeFileSync(counterFile, String(attempts));
process.stderr.write(
  `Antes de terminar, corrige estos errores en los archivos que cambiaste (intento ${attempts} de ${MAX_RETRIES}):\n\n${problems.join('\n\n')}\n`
);
process.exit(2);
