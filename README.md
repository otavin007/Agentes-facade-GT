# Equipe multiagente no Facade

Você conversa só com o **Orquestrador**. Ele delega para Dev 1, Dev 2, Debugger / Tester e Escritor Técnico, visíveis no Facade.

## Pré-requisitos
- Claude Code com o seu próprio login (testado na 2.1.337)
- Extensão Facade no VS Code (testado na 0.1.5), com as configurações abertas ao menos uma vez
- Node.js e Postman CLI
- Cópia local do Vault `granatech-brain`
- MCP `granatech-obsidian` configurado (ver README do projeto `consignado-trabalhador`)

## Instalação
```
node install.mjs "C:\caminho\para\granatech-brain"
```
Depois, no Facade: New Agent → **Orquestrador**.

O script copia os agentes para `~/.claude/agents`, o guard para `~/.claude/facade-team`, acrescenta as cinco entradas no `~/.facade/facade.json` e define `yolo: false`. Arquivos que ele alterar ganham cópia `.bak-<data>` ao lado. Entradas que você já tem com o mesmo nome não são tocadas.

## O que esperar com `yolo: false`
- Os agentes pedem aprovação no terminal de cada um. Se a equipe parecer parada, olhe os terminais.
- Um agente só enxerga a própria família: deixe o Orquestrador criar os outros, não abra os demais à mão.

## Limites
- O guard bloqueia os comandos perigosos mais comuns (push, merge, deploy, migration, destrutivos), mas **não é um sandbox**.
- Os agentes da equipe não veem o arquivo aberto nem a seleção do editor. É necessário para as mensagens entre eles funcionarem.
- Não use `--agent` nos perfis: quebra o `send_message` do Facade.
