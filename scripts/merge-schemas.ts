/**
 * Prisma Schema Merge Tool
 *
 * Scans all packages/<star>/prisma/schema.prisma files, extracts model
 * and enum definitions, merges them into apps/api/prisma/schema.prisma.
 *
 * Usage: npx tsx scripts/merge-schemas.ts
 */

import { readFileSync, writeFileSync, existsSync, readdirSync } from 'fs';
import { join, resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const ROOT = resolve(__dirname, '..');
const PACKAGES_DIR = join(ROOT, 'packages');
const OUTPUT_FILE = join(ROOT, 'apps', 'api', 'prisma', 'schema.prisma');

// Prisma header (generator + datasource)
const HEADER = `generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "mysql"
  url      = env("DATABASE_URL")
}
`;

/**
 * Extract model/enum definition blocks from a schema file
 */
function extractDefinitions(content: string): string[] {
  const blocks: string[] = [];
  const lines = content.split('\n');
  let currentBlock: string[] = [];
  let inBlock = false;
  let braceCount = 0;

  for (const line of lines) {
    const trimmed = line.trim();

    // Skip generator/datasource blocks
    if (trimmed.startsWith('generator ') || trimmed.startsWith('datasource ')) {
      inBlock = true;
      braceCount = 0;
    }

    if (inBlock) {
      braceCount += (line.match(/{/g) || []).length;
      braceCount -= (line.match(/}/g) || []).length;
      if (braceCount <= 0 && trimmed.includes('}')) {
        inBlock = false;
      }
      continue;
    }

    // Detect model/enum start
    if (trimmed.startsWith('model ') || trimmed.startsWith('enum ')) {
      currentBlock = [line];
      braceCount = (line.match(/{/g) || []).length - (line.match(/}/g) || []).length;
      if (braceCount <= 0) {
        blocks.push(currentBlock.join('\n'));
        currentBlock = [];
      }
      continue;
    }

    if (currentBlock.length > 0) {
      currentBlock.push(line);
      braceCount += (line.match(/{/g) || []).length;
      braceCount -= (line.match(/}/g) || []).length;
      if (braceCount <= 0) {
        blocks.push(currentBlock.join('\n'));
        currentBlock = [];
      }
      continue;
    }

    // Collect standalone comment lines (preceding model/enum)
    if (trimmed.startsWith('//') && currentBlock.length === 0) {
      // Keep comment, may belong to the next model
      currentBlock.push(line);
    } else if (trimmed === '' && currentBlock.length > 0) {
      // Empty line may separate comment from model
      currentBlock.push(line);
    } else if (currentBlock.length > 0 && !trimmed.startsWith('model ') && !trimmed.startsWith('enum ')) {
      // If collected comments are not followed by model/enum, discard
      currentBlock = [];
    }
  }

  return blocks;
}

function main() {
  console.log('Scanning packages for Prisma schemas...\n');

  const packages = readdirSync(PACKAGES_DIR, { withFileTypes: true })
    .filter(d => d.isDirectory())
    .map(d => d.name);

  const allBlocks: { pkg: string; blocks: string[] }[] = [];

  for (const pkg of packages) {
    const schemaPath = join(PACKAGES_DIR, pkg, 'prisma', 'schema.prisma');
    if (!existsSync(schemaPath)) continue;

    const content = readFileSync(schemaPath, 'utf-8');
    const blocks = extractDefinitions(content);

    if (blocks.length > 0) {
      allBlocks.push({ pkg, blocks });
      console.log(`  [OK] ${pkg}: ${blocks.length} definitions`);
    }
  }

  if (allBlocks.length === 0) {
    console.log('  [WARN] No schemas found in packages.');
    return;
  }

  // Dedup: keep only the first occurrence of each model/enum name
  const seen = new Set<string>();
  const uniqueBlocks: string[] = [];

  for (const { blocks } of allBlocks) {
    for (const block of blocks) {
      const match = block.match(/^(model|enum)\s+(\w+)/m);
      if (match) {
        const name = match[2];
        if (seen.has(name)) {
          console.log(`  [WARN] Duplicate "${name}" skipped`);
          continue;
        }
        seen.add(name);
      }
      uniqueBlocks.push(block);
    }
  }

  // Compose output
  const output = HEADER + '\n' + uniqueBlocks.join('\n\n') + '\n';

  writeFileSync(OUTPUT_FILE, output, 'utf-8');
  console.log(`\nMerged ${uniqueBlocks.length} definitions -> ${OUTPUT_FILE}`);
  console.log('Run "npx prisma generate" to update the client.\n');
}

main();
