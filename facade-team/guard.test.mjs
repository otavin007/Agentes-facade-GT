import assert from 'node:assert';
import { check } from './guard.mjs';

const sh = (command) => ({ tool_name: 'Bash', tool_input: { command } });
const wr = (file_path) => ({ tool_name: 'Write', tool_input: { file_path }, cwd: 'C:/proj' });
const vault = '{{VAULT}}';

for (const c of ['git push origin x', 'git -C a merge main', 'git reset --hard', 'git checkout -- .', 'npm run migration:run', 'vercel deploy', 'rm -rf dist', 'git status && git push'])
  assert(check('dev', sh(c)), `deveria bloquear: ${c}`);
for (const c of ['git status', 'git diff', 'git worktree add ../x -b y', 'npx tsc --noEmit', 'npm test', 'postman collection run a.json'])
  assert(!check('dev', sh(c)), `deveria liberar: ${c}`);

assert(!check('dev', wr('src/a.ts')));
assert(check('tester', wr('src/a.ts')));
assert(!check('tester', wr('docs/postman/x/a.postman_collection.json')));
assert(!check('writer', wr(`${vault}/produtos/nota.md`)));
assert(check('writer', wr('src/a.ts')));
assert(check('writer', wr(`${vault}/../fora.md`)));
assert(check('writer', wr(`${vault}-copia/a.md`)));
assert(check('writer', wr(`${vault}/.git/config`)));
assert(check('writer', sh('echo oi')));
console.log('guard: OK');
