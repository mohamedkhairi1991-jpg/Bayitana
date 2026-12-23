// ينسخ ملفات التطبيق إلى www/ حتى يغلّفها Capacitor كتطبيق أندرويد
import fs from 'fs';
const out = 'www';
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
for (const f of ['index.html', 'app.js', 'art.js', 'theme.css', 'store.js', 'config.js', 'manifest.webmanifest', 'sw.js', 'version.json']) fs.copyFileSync(f, `${out}/${f}`);
for (const d of ['vendor', 'icons', 'runners']) fs.cpSync(d, `${out}/${d}`, { recursive: true });
console.log('www ready');
