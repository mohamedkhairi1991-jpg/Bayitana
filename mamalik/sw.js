/* ممالك بيتنا: نطاق مستقل حتى ما يتعامل عامل الخدمة مال تطبيق البيت (../sw.js) مع صفحات اللعبة.
 * ما يخزن أي شي ولا يلمس ذاكرة تطبيق البيت. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
