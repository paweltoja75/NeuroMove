// Kopiuje pliki aplikacji webowej do www/ — z tego katalogu Capacitor
// pakuje aplikację na Androida. Strona na GitHub Pages dalej działa z katalogu głównego.
import { cpSync, mkdirSync, rmSync } from 'node:fs';

const FILES = ['index.html', 'manifest.webmanifest', 'icon.svg', 'css', 'js'];

rmSync('www', { recursive: true, force: true });
mkdirSync('www');
for (const f of FILES) cpSync(f, `www/${f}`, { recursive: true });
console.log('www/ gotowe:', FILES.join(', '));
