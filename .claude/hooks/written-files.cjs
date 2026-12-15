// Registro de los archivos que escribió cada agente, en el directorio temporal.
// Lo completa guard.cjs en cada Edit o Write y lo lee verify-on-stop.cjs al terminar, para no tocar
// los archivos que la persona tenga a medio editar.
const fs = require('fs');
const os = require('os');
const path = require('path');

// Dentro de un subagente, session_id es el de la sesión principal: agent_id es el que lo distingue.
function agentKey(input) {
  return String(input.agent_id || input.session_id || 'default').replace(/[^\w-]/g, '_');
}

function recordFile(input) {
  return path.join(os.tmpdir(), `qa-ai-lab-files-${agentKey(input)}.txt`);
}

function recordWrite(input, file) {
  fs.appendFileSync(recordFile(input), `${file}\n`);
}

function writtenFiles(input) {
  const file = recordFile(input);
  if (!fs.existsSync(file)) return [];
  return [...new Set(fs.readFileSync(file, 'utf8').split('\n').filter(Boolean))];
}

function clearWrites(input) {
  fs.rmSync(recordFile(input), { force: true });
}

module.exports = { agentKey, recordWrite, writtenFiles, clearWrites };
