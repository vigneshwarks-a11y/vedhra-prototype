// Builds three single-portal files: each one shows only its own portal (no portal switch) and opens on its home.
// Run by `npm run build:standalone`, after tsc. Vite empties its outDir on every build, so each portal builds into a temp
// folder and is copied out.
import fs from 'node:fs';
import { execSync } from 'node:child_process';
const PORTALS = [
  ['faculty', 'Faculty', ''],
  ['student', 'Student', 'student'],
  ['admin', 'Admin', 'admin'],
];
fs.rmSync('standalone', { recursive: true, force: true });
fs.mkdirSync('standalone');
for (const [id, name, hash] of PORTALS) {
  execSync(`npx vite build --config vite.single.config.ts --outDir standalone/.${id} --logLevel error`, { stdio: 'inherit', env: { ...process.env, VITE_PORTAL: id } });
  let html = fs.readFileSync(`standalone/.${id}/index.html`, 'utf8');
  html = html.replace(/<title>[^<]*<\/title>/, `<title>Vedhra · ${name} portal</title>` + (hash ? `<script>if(!location.hash.startsWith("#/${hash}"))location.hash="#/${hash}";</script>` : ''));
  fs.writeFileSync(`standalone/vedhra-${id}-portal.html`, html);
  fs.rmSync(`standalone/.${id}`, { recursive: true, force: true });
  console.log(`standalone/vedhra-${id}-portal.html (${(html.length / 1024).toFixed(0)} KB)`);
}
