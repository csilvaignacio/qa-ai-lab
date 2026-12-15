// Análisis mínimo de comandos de shell, compartido por guard.cjs y secrets-guard.cjs.

// Separa un comando en órdenes simples (por ;, &, | y saltos de línea) respetando las comillas.
// Devuelve { segments, words, unsafe }: las órdenes; las palabras, con una marca si tienen comodines
// fuera de comillas; y el primer elemento que escribe en un archivo (>) o que impide saber qué se
// ejecuta ($(...) o `...`).
function parse(command) {
  const segments = [];
  const words = [];
  let unsafe;
  let segment = '';
  let word = { text: '', glob: false };
  let quote = '';

  const endWord = () => {
    if (word.text) words.push(word);
    word = { text: '', glob: false };
  };
  const endSegment = () => {
    endWord();
    if (segment.trim()) segments.push(segment.trim());
    segment = '';
  };

  for (let i = 0; i < command.length; i++) {
    const c = command[i];
    if (c === '\\' && quote !== "'") {
      // Carácter escapado: se copia tal cual. Barra y salto de línea continúan la orden.
      const next = command[++i] || '';
      if (next === '\n') continue;
      word.text += c + next;
      segment += c + next;
      continue;
    }
    if (quote !== "'" && (c === '`' || (c === '$' && command[i + 1] === '('))) {
      unsafe = unsafe || 'una sustitución de comandos ($(...) o `...`)';
    }
    if (quote) {
      if (c === quote) quote = '';
      else word.text += c;
      segment += c;
      continue;
    }
    // Redirecciones que no escriben archivos: 2>&1, >/dev/null, 2>/dev/null, &>/dev/null.
    const harmless = /^(\d?>&\d|(&|\d)?>\s*(\/dev\/null|\$null|nul))(?=[\s;|&)]|$)/i.exec(
      command.slice(i)
    );
    if (harmless && (!/\d/.test(c) || !word.text)) {
      i += harmless[0].length - 1;
      endWord();
    } else if (c === '"' || c === "'") {
      quote = c;
      segment += c;
    } else if (/[;&|\n]/.test(c)) {
      endSegment();
    } else if (/\s/.test(c)) {
      endWord();
      segment += c;
    } else {
      if (c === '>') unsafe = unsafe || 'una redirección a un archivo (>)';
      if (c === '<') unsafe = unsafe || 'una redirección de entrada (<)';
      if (/[*?[{]/.test(c)) word.glob = true;
      word.text += c;
      segment += c;
    }
  }
  if (quote) unsafe = unsafe || 'comillas sin cerrar';
  endSegment();
  return { segments, words, unsafe };
}

// Convierte un comodín de shell (*, ?, [..], {a,b}) en una expresión regular.
function globToRegExp(glob) {
  const body = glob
    .replace(/[.+^$()|\\]/g, '\\$&')
    .replace(/\{([^}]*)\}/g, (_, list) => `(${list.split(',').join('|')})`)
    .replace(/\*/g, '.*')
    .replace(/\?/g, '.');
  try {
    return new RegExp(`^${body}$`, 'i');
  } catch {
    return /^/; // Comodín que no se entiende: se trata como si coincidiera con todo.
  }
}

module.exports = { parse, globToRegExp };
