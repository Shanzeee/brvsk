import { mkdir, copyFile, rm } from 'node:fs/promises';
import { dirname } from 'node:path';

const files = [
  'index.html', 'oferta/index.html', 'kontakt/index.html', 'cv/index.html',
  'robots.txt', 'sitemap.xml', 'favicon.svg',
  ...['brvsk.png', 'cv.png', 'planeta.png', 'planeta-mobile.png', 'grafik.svg',
    'housemate.svg', 'icons.svg', 'zenith.svg', 'style.css', 'site.js', 'contact.js',
    'Kacper-Barwinski-CV.pdf', 'fonts/OFL.txt', 'fonts/plus-jakarta-sans-latin-wght-normal.woff2',
    'fonts/plus-jakarta-sans-latin-ext-wght-normal.woff2'].map(name => 'assets/' + name)
];
const output = new URL('./.public/', import.meta.url);
await rm(output, { recursive: true, force: true });
for (const name of files) {
  await mkdir(new URL(dirname(name), output), { recursive: true });
  await copyFile(new URL(name, import.meta.url), new URL(name, output));
}
