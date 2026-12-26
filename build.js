import { mkdir, copyFile, cp } from 'node:fs/promises';
await mkdir('dist', { recursive: true });
for (const file of ['index.html','styles.css','app.js','validator.js','results.css','towers.jpg']) await copyFile(file, 'dist/' + file);
await cp('fonts', 'dist/fonts', { recursive: true });
console.log('Static build ready in dist/');
