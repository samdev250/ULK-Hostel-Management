import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const requiredPaths = [
  'backend/package.json',
  'frontend/package.json',
  'backend/src/app.js',
  'frontend/src/App.jsx',
];

let ok = true;
for (const relPath of requiredPaths) {
  const fullPath = join(root, relPath);
  if (existsSync(fullPath)) {
    console.log(`OK    ${relPath}`);
  } else {
    console.error(`MISSING ${relPath}`);
    ok = false;
  }
}

const envFile = join(root, 'backend', '.env');
if (existsSync(envFile)) {
  const content = readFileSync(envFile, 'utf8');
  const configured = /SUPABASE_URL=https:\/\/.+\.supabase\.co/.test(content)
    && /SUPABASE_ANON_KEY=(?!your-).+/.test(content);
  console.log(configured ? 'OK    Supabase credentials configured' : 'WARN  Supabase credentials are placeholders');
} else {
  console.log('WARN  backend/.env not found (run npm run setup)');
}

process.exit(ok ? 0 : 1);
