/**
 * Fix encoding corruption in Vue files.
 *
 * The corruption pattern: when a Chinese character's 3rd UTF-8 byte
 * and the following ASCII byte both get corrupted, producing
 * U+FFFD followed by '?' (0x3F) in the decoded string.
 *
 * This script provides a comprehensive mapping of known corrupted
 * strings to their correct values.
 */

import { readFileSync, writeFileSync, readdirSync } from 'fs';
import { join } from 'path';

// Comprehensive mapping: corrupted string -> correct string
// The \uFFFD? represents the corrupted char + delimiter
const REPLACEMENTS = [
  // ===== Common in attribute values: X + closing " =====
  // placeholder="...名\uFFFD?" -> "...名称"
  [/名\uFFFD\?/g, '名称"'],
  [/称\uFFFD\?/g, '称"'],
  // placeholder="状\uFFFD?" -> "状态"
  [/状\uFFFD\?/g, '状态"'],
  // placeholder="...码\uFFFD?" -> "...码" (but 码 itself might be corrupted)
  [/编\uFFFD\?/g, '编码"'],
  [/密\uFFFD\?/g, '密码"'],
  // placeholder="...箱\uFFFD?" -> "...箱"
  [/邮\uFFFD\?/g, '邮箱"'],
  // label="版\uFFFD?" -> label="版本"
  [/版\uFFFD\?/g, '版本"'],
  // label="模\uFFFD?" -> label="模式"  
  [/模\uFFFD\?/g, '模式"'],
  // placeholder="...标\uFFFD?" -> "标题"
  [/标\uFFFD\?/g, '标题"'],
  // placeholder="...描\uFFFD?" -> "描述"
  [/描\uFFFD\?/g, '描述"'],
  // placeholder="...用\uFFFD?" -> "用户"
  [/户\uFFFD\?/g, '户名"'],
  // "...卡\uFFFD?" -> "卡片"
  [/卡\uFFFD\?/g, '卡片"'],
  // "...姓\uFFFD?" -> "姓名"
  [/姓\uFFFD\?/g, '姓名"'],
  // "...信\uFFFD?" -> "信息"
  [/信\uFFFD\?/g, '信息"'],
  // "...设\uFFFD?" -> "设置"
  [/设\uFFFD\?/g, '设置"'],
  // "...简\uFFFD?" -> "简介"
  [/简\uFFFD\?/g, '简介"'],
  // 昵\uFFFD? -> 昵称
  [/昵\uFFFD\?/g, '昵称"'],

  // ===== In closing tags: X + < =====
  // 态\uFFFD?/div> -> 态</div>
  // But actually the preceding char varies

  // ===== In single-quoted template expressions: 'X\uFFFD?' =====
  [/'未连\uFFFD\?/g, "'未连接'"],
  [/'运行\uFFFD\?/g, "'运行中'"],
  [/'已停\uFFFD\?/g, "'已停止'"],
  [/'已发\uFFFD\?/g, "'已发布'"],
  [/'可\uFFFD\?/g, "'可选'"],
  [/'草\uFFFD\?/g, "'草稿'"],
  [/'未激\uFFFD\?/g, "'未激活'"],
  [/'已禁\uFFFD\?/g, "'已禁用'"],
  [/'已绑\uFFFD\?/g, "'已绑定'"],
  [/'未绑\uFFFD\?/g, "'未绑定'"],
  [/'新窗\uFFFD\?/g, "'新窗口'"],
  [/'管理\uFFFD\?/g, "'管理员'"],
  [/'普通用\uFFFD\?/g, "'普通用户'"],
  [/'未设\uFFFD\?/g, "'未设置'"],
  [/'未分\uFFFD\?/g, "'未分配'"],

  // ===== In JS single-quoted strings: '...X\uFFFD?; =====
  [/激\uFFFD\?;/g, '激活\';'],
  [/禁\uFFFD\?;/g, '禁用\';'],

  // ===== In object literals: title: '状\uFFFD?, =====
  [/态\uFFFD\?,/g, "态',"],
  [/号\uFFFD\?,/g, "号',"],
  [/数\uFFFD\?,/g, "数',"],

  // ===== In closing HTML tags =====
  [/员\uFFFD\?\/div>/g, '员</div>'],
  [/态\uFFFD\?\/div>/g, '态</div>'],
  [/态\uFFFD\?\/h3>/g, '态</h3>'],
  [/库\uFFFD\?\/span>/g, '库</span>'],
  [/号\uFFFD\?\/label>/g, '号</label>'],
  [/号\uFFFD\?\/div>/g, '号</div>'],
  [/介\uFFFD\?\/label>/g, '介</label>'],
  [/色\uFFFD\?\/span>/g, '色</span>'],
  [/织\uFFFD\?\/div>/g, '织</div>'],
  [/置\uFFFD\?\/p>/g, '置</p>'],
  [/息\uFFFD\? -->/g, '息 -->'],
  [/录\uFFFD\? -->/g, '录 -->'],
  [/片\uFFFD\?\/span>/g, '片</span>'],

  // ===== 例如：(colon after 如) =====
  [/如\uFFFD\?/g, '如：'],

  // ===== 男/女 before </t-radio> =====
  [/男\uFFFD\?\/t-radio>/g, '男</t-radio>'],
  [/女\uFFFD\?\/t-radio>/g, '女</t-radio>'],

  // ===== In MessagePlugin warnings =====
  [/称\uFFFD\?\)/g, "称');"],
  [/码\uFFFD\?\)/g, "码');"],
  [/接\uFFFD\?\)/g, "接');"],
  [/整\uFFFD\?\)/g, "整');"],
  [/致\uFFFD\?\)/g, "致');"],
  [/位\uFFFD\?\)/g, "位');"],
  [/线\uFFFD\?\)/g, "线');"],

  // ===== In template literals =====
  [/织\uFFFD\?\{/g, '织「${'],  // 组织「${
  [/有\uFFFD\?\$/g, '有 ${'],   // 共有 ${

  // ===== Various =====
  [/志\uFFFD\?/g, "志'"],     // 日志'
  [/话\uFFFD\?/g, "话'"],     // 会话'
  [/容\uFFFD\?/g, '容"'],     // 内容"
  [/次\uFFFD\?\/span>/g, '次</span>'],  // 次</span>
  [/窗\uFFFD\?/g, '窗口"'],   // 新窗口
  [/口\uFFFD\?/g, '口"'],     // 窗口

  // ===== Fallback: any remaining \uFFFD followed by specific patterns =====
  [/\uFFFD\?\/div>/g, '</div>'],
  [/\uFFFD\?\/span>/g, '</span>'],
  [/\uFFFD\?\/h3>/g, '</h3>'],
  [/\uFFFD\?\/label>/g, '</label>'],
  [/\uFFFD\?\/p>/g, '</p>'],
  [/\uFFFD\?\/t-radio>/g, '</t-radio>'],
  [/\uFFFD\? \/>/g, '" />'],
  [/\uFFFD\?">/g, '">'],
  [/\uFFFD\? -->/g, ' -->'],
];

const packagesDir = join(process.cwd(), 'packages');
const dirs = readdirSync(packagesDir, { withFileTypes: true })
  .filter(d => d.isDirectory() && d.name.endsWith('-module'));

let totalFixed = 0;
let remaining = 0;

for (const dir of dirs) {
  const viewsDir = join(packagesDir, dir.name, 'admin', 'views');
  let files;
  try {
    files = readdirSync(viewsDir).filter(f => f.endsWith('.vue'));
  } catch {
    continue;
  }

  for (const file of files) {
    const filePath = join(viewsDir, file);
    let content = readFileSync(filePath, 'utf-8');
    const original = content;

    for (const [pattern, replacement] of REPLACEMENTS) {
      content = content.replace(pattern, replacement);
    }

    if (content !== original) {
      writeFileSync(filePath, content, 'utf-8');
      console.log(`Fixed: ${dir.name}/admin/views/${file}`);
      totalFixed++;
    }

    // Check for remaining corruption
    const remainingCount = (content.match(/\uFFFD/g) || []).length;
    if (remainingCount > 0) {
      remaining += remainingCount;
      console.log(`  Still has ${remainingCount} corrupted chars`);
      // Show context for each remaining corruption
      const lines = content.split('\n');
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].includes('\uFFFD')) {
          const lineContent = lines[i].trim().substring(0, 100);
          console.log(`    Line ${i + 1}: ${lineContent}`);
        }
      }
    }
  }
}

console.log(`\nFixed ${totalFixed} files. ${remaining} corrupted chars remaining.`);
