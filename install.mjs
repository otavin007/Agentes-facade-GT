import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';

const fail = (message) => { console.error(message); process.exit(1); };
const slash = (p) => path.resolve(p).split(path.sep).join('/');
const kit = path.dirname(fileURLToPath(import.meta.url));
const home = os.homedir();
const config = path.join(home, '.facade', 'facade.json');

if (!process.argv[2]) fail('Uso: node install.mjs "<pasta do Vault granatech-brain>"');
const vault = slash(process.argv[2]);
if (!fs.existsSync(path.join(vault, 'AGENTS.md'))) fail(`Vault inválido (sem AGENTS.md): ${vault}`);
if (!fs.existsSync(config)) fail(`Não achei ${config}. Instale a extensão Facade e abra as configurações dela uma vez.`);

let facade = fs.readFileSync(config, 'utf8');
if (!/"clis"\s*:\s*\{/.test(facade)) fail('facade.json sem o bloco "clis". Nada foi alterado.');

const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const backup = (file) => { if (fs.existsSync(file)) fs.copyFileSync(file, `${file}.bak-${stamp}`); };
const fill = (text) => text.replaceAll('{{VAULT}}', () => vault).replaceAll('{{HOME}}', () => slash(home));

for (const [from, to] of [['agents', '.claude/agents'], ['facade-team', '.claude/facade-team']]) {
  fs.mkdirSync(path.join(home, to), { recursive: true });
  for (const name of fs.readdirSync(path.join(kit, from))) {
    const target = path.join(home, to, name);
    const content = fill(fs.readFileSync(path.join(kit, from, name), 'utf8'));
    if (fs.existsSync(target) && fs.readFileSync(target, 'utf8') === content) continue;
    backup(target);
    fs.writeFileSync(target, content);
  }
}

const active = facade.replace(/^\s*\/\/.*$/gm, '');
const missing = [];
for (const line of fill(fs.readFileSync(path.join(kit, 'facade-entries.jsonc'), 'utf8')).split(/\r?\n/)) {
  if (!line.trim()) continue;
  const name = line.trim().split('"')[1];
  if (active.includes(`"${name}":`)) console.log(`Já existe no facade.json, mantido como está: ${name}`);
  else missing.push(line.trimEnd());
}

const before = facade;
if (missing.length) facade = facade.replace(/"clis"\s*:\s*\{/, (open) => `${open}\n${missing.join('\n')}`);
facade = facade.replace(/^(\s*"Escritor Técnico":.*--disallowedTools=mcp__aws-mcp,mcp__obsidian)"/m, '$1,mcp__replica"');
if (/^\s*"yolo"\s*:/m.test(facade)) facade = facade.replace(/^(\s*"yolo"\s*:\s*)true/m, '$1false');
else facade = facade.replace(/"clis"\s*:/, '"yolo": false,\n\t"clis":');
if (facade !== before) {
  backup(config);
  fs.writeFileSync(config, facade);
}

execFileSync(process.execPath, [path.join(home, '.claude/facade-team/guard.test.mjs')], { stdio: 'inherit' });
await setupReplica();
console.log('Instalado com yolo: false. Agentes já abertos precisam ser reiniciados.');

async function setupReplica() {
  const windows = process.platform === 'win32';
  const run = (command, args) => spawnSync(command, args, { stdio: 'inherit', shell: windows }).status === 0;

  if (spawnSync('uvx', ['--version'], { shell: windows }).status !== 0) {
    console.log('Instalando o uv, necessário para o MCP da réplica...');
    const installed = windows
      ? run('winget', ['install', '--id', 'astral-sh.uv', '-e', '--accept-source-agreements', '--accept-package-agreements'])
      : run('sh', ['-c', 'curl -LsSf https://astral.sh/uv/install.sh | sh']);
    if (!installed) console.error('Não consegui instalar o uv. Instale por https://docs.astral.sh/uv/ para usar a réplica.');
  }

  const claudeConfig = path.join(home, '.claude.json');
  const servers = fs.existsSync(claudeConfig) ? JSON.parse(fs.readFileSync(claudeConfig, 'utf8')).mcpServers : {};
  if (servers?.replica) console.log('MCP replica já registrado, mantido como está.');
  else if (!run('claude', ['mcp', 'add', '--scope', 'user', 'replica', '-e', 'DATABASE_URI=${GRANATECH_REPLICA_URI}', '--', 'uvx', '--python', '3.12', 'postgres-mcp@0.4.0', '--access-mode=restricted']))
    console.error('Não consegui registrar o MCP replica. Confira se o comando "claude" funciona e rode o instalador de novo.');

  if (process.env.GRANATECH_REPLICA_URI) return;
  const pending = 'Réplica sem conexão: rode o instalador de novo quando tiver a URI.';
  if (!process.stdin.isTTY) return console.log(pending);
  const prompt = createInterface({ input: process.stdin, output: process.stdout });
  const uri = (await prompt.question('URI da réplica (peça ao time; Enter para pular): ')).trim();
  prompt.close();
  if (!uri) return console.log(pending);
  if (!/^postgres(ql)?:\/\/[^\s:@/]+:[^\s@/]+@[^\s@/]+\/\S+$/.test(uri)) return console.error(`URI inválida, nada foi salvo. Formato: postgresql://usuario:senha@host:5432/banco?sslmode=require\n${pending}`);
  if (windows) execFileSync('setx', ['GRANATECH_REPLICA_URI', uri], { stdio: 'ignore' });
  else console.log('Acrescente ao seu ~/.zshrc ou ~/.bashrc: export GRANATECH_REPLICA_URI="<a URI que você colou>"');
}
