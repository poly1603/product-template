import { readFileSync, writeFileSync, readdirSync } from 'fs';
import { join } from 'path';

const packagesDir = join(process.cwd(), 'packages');
const dirs = readdirSync(packagesDir, { withFileTypes: true })
  .filter(d => d.isDirectory() && d.name.endsWith('-module'));

for (const dir of dirs) {
  const viewsDir = join(packagesDir, dir.name, 'admin', 'views');
  let files;
  try {
    files = readdirSync(viewsDir).filter(f => f.endsWith('.vue'));
  } catch { continue; }

  for (const file of files) {
    const filePath = join(viewsDir, file);
    let content = readFileSync(filePath, 'utf-8');
    const original = content;

    // Fix: '...Chinese..." -> '...Chinese...'
    // Pattern: single quote, then chars including Chinese, ending with double quote
    // This only applies where the string started with ' and should end with '
    content = content.replace(/'([^'"\n]*[\u4e00-\u9fff]+)"/g, (match, inner) => {
      // Make sure this isn't inside a double-quoted HTML attribute
      return `'${inner}'`;
    });

    // Also fix in template expressions: {{ ... '...Chinese..." ... }}
    // And in JS code: return '...Chinese...";

    if (content !== original) {
      writeFileSync(filePath, content, 'utf-8');
      console.log(`Fixed: ${dir.name}/admin/views/${file}`);
      
      // Show what changed
      const origLines = original.split('\n');
      const newLines = content.split('\n');
      for (let i = 0; i < origLines.length; i++) {
        if (origLines[i] !== newLines[i]) {
          console.log(`  L${i+1}: ${origLines[i].trim().substring(0, 80)}`);
          console.log(`     -> ${newLines[i].trim().substring(0, 80)}`);
        }
      }
    }
  }
}

console.log('\nDone');
