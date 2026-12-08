import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const VAULT = '{{VAULT}}';
const home = os.homedir();
const norm = (p) => path.resolve(p).replaceAll('\\', '/').toLowerCase();
const under = (file, dir) => `${norm(file)}/`.startsWith(`${norm(dir)}/`);

const DANGEROUS = [
  /\bgit\b[^|;&\n]*\s(push|merge|rebase|clean)\b/i,
  /\bgit\b[^|;&\n]*\sreset\b[^|;&\n]*--hard/i,
  /\bgit\b[^|;&\n]*\s(checkout|restore)\b[^|;&\n]*(\s--(\s|$)|\s\.(\s|$))/i,
  /\bgh\s+(pr\s+merge|release|workflow\s+run)\b/i,
  /\b(vercel|eas)\b[^|;&\n]*(\s--prod\b|\sdeploy\b|\ssubmit\b)/i,
  /\b(npm|pnpm|yarn)\s+publish\b/i,
  /\b(cdk\s+(deploy|destroy)|terraform\s+(apply|destroy)|docker\s+push|kubectl\s+(apply|delete))\b/i,
  /\baws\b[^|;&\n]*\s(delete|terminate|update|put|deploy|rm|sync)[\w-]*/i,
  /migration:(run|revert|generate|create)|schema:(sync|drop)|\bsynchronize\b.*(--|run)/i,
  /\b(drop|truncate)\s+(table|database|schema)\b|\bdelete\s+from\b/i,
  /\brm\s+-\w*(rf|fr)\w*\b|Remove-Item\b[^|;\n]*-Recurse/i,
];

const TEST_PATH = /(^|\/)(test|tests|__tests__|e2e|postman|\.postman)\/|\.(spec|test|e2e-spec)\.[jt]sx?$|\.postman_(collection|environment)\.json$/i;

export function check(role, { tool_name: tool, tool_input: input = {}, cwd = '.' }) {
  if (tool === 'Bash' || tool === 'PowerShell') {
    if (role === 'writer') return 'O Escritor Técnico não executa comandos.';
    const hit = DANGEROUS.find((re) => re.test(input.command ?? ''));
    return hit ? 'Comando bloqueado (push, merge, deploy, migration ou operação destrutiva). Peça autorização ao usuário via Orquestrador.' : null;
  }
  const target = input.file_path ?? input.notebook_path;
  if (!target) return null;
  const file = path.resolve(cwd, target);
  if (under(file, `${home}/.claude/facade-team`) || under(file, `${home}/.claude/agents`) || under(file, `${home}/.facade`))
    return 'Configuração da equipe é protegida.';
  if (role === 'writer') {
    const blocked = !under(file, VAULT) || /\/(\.git|\.obsidian|\.claude-plugin|\.ferramentas)\//.test(`${norm(file)}/`);
    return blocked ? `O Escritor Técnico só escreve em notas do Vault ${VAULT}.` : null;
  }
  if (role === 'tester' && !TEST_PATH.test(norm(file)) && !under(file, os.tmpdir()))
    return 'O Debugger/Tester só edita artefatos de teste. Encaminhe a correção ao desenvolvedor.';
  return null;
}

if (process.argv[1] && norm(process.argv[1]) === norm(fileURLToPath(import.meta.url))) {
  let raw = '';
  for await (const chunk of process.stdin) raw += chunk;
  let reason;
  try {
    reason = check(process.argv[2], JSON.parse(raw));
  } catch (error) {
    reason = `guard falhou: ${error.message}`;
  }
  if (reason) {
    console.error(reason);
    process.exit(2);
  }
}
