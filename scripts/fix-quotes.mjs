import { readFileSync, writeFileSync, readdirSync } from 'fs';
import { join } from 'path';

// Fix pattern: inside single-quoted JS strings, double quotes were incorrectly inserted
// e.g., title: '状态", width -> should be title: '状态', width
// Pattern: single quote ... Chinese ... double quote followed by non-quote char
const FIX_PATTERN = /title: '([^']*?)"/g;
const LABEL_FIX = /label: '([^']*?)"/g;
const NAME_FIX = /name: '([^']*?)"/g;
const PLACEHOLDER_SINGLE_FIX = /placeholder='([^']*?)"/g;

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

    // Fix mismatched quotes in JS object properties: title: '...Chinese..."  -> '...Chinese...'
    content = content.replace(/: '([^'\n]*[\u4e00-\u9fff])"/g, (match, inner) => {
      return `: '${inner}'`;
    });

    // Fix in HTML attributes: label="...Chinese..." where the last " was supposed to be the closing
    // Also fix MessagePlugin.warning('...Chinese...")
    content = content.replace(/\('([^'\n]*[\u4e00-\u9fff])"\)/g, (match, inner) => {
      return `('${inner}')`;
    });

    // Fix placeholder: placeholder="...Chinese..." where extra " was added
    // Look for placeholder="...text" text" pattern (double closing quote)
    
    if (content !== original) {
      writeFileSync(filePath, content, 'utf-8');
      console.log(`Fixed quotes: ${dir.name}/admin/views/${file}`);
    }
  }
}

console.log('Done');
