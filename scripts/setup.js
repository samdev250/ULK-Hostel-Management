import { existsSync, copyFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const templates = [
  ['.env.example', '.env'],
  ['backend/.env.example', 'backend/.env'],
  ['frontend/.env.example', 'frontend/.env'],
];

for (const [source, target] of templates) {
  const from = join(root, source);
  const to = join(root, target);
  mkdirSync(dirname(to), { recursive: true });
  if (!existsSync(to)) {
    copyFileSync(from, to);
    console.log(`Created ${target} from ${source}`);
  } else {
    console.log(`Skipped ${target} (already exists)`);
  }
}

console.log('\nNext steps:');
console.log('  1. Fill in Supabase credentials in .env, backend/.env and frontend/.env');
console.log('  2. Run: npm run install:all');
console.log('  3. Run: npm run dev');
