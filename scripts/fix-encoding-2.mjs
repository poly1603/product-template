import { readFileSync, writeFileSync } from 'fs';

const fixes = [
  ['packages/app-module/admin/views/AppConfigPage.vue', [
    [/Google Play \uFFFD\?APK/g, 'Google Play \u6216 APK'],
    [/\u516C\u544A\u5185\uFFFD\?/g, '\u516C\u544A\u5185\u5BB9"'],
  ]],
  ['packages/app-module/admin/views/ReleasesPage.vue', [
    [/\u6700\uFFFD\?/g, '\u6700\u65B0"'],
    [/\u7248\u672C\uFFFD\? /g, '\u7248\u672C\u53F7" '],
    [/\u7248\u672C\uFFFD\?,/g, "\u7248\u672C\u53F7',"],
  ]],
  ['packages/cms-module/admin/views/DocsManagePage.vue', [
    [/URL\uFFFD\?>/g, 'URL)">' ],
  ]],
  ['packages/cms-module/admin/views/MenusPage.vue', [
    [/ \uFFFD\?https/g, ' \u6216 https'],
  ]],
  ['packages/cms-module/admin/views/PortalConfigPage.vue', [
    [/\u65E0\(\uFFFD\?Zap/g, '\u540D(\u5982 Zap'],
  ]],
  ['packages/user-module/admin/views/OrganizationsPage.vue', [
    [/\u5171\uFFFD\?\$/g, '\u5171\u6709 $'],
  ]],
  ['packages/user-module/admin/views/ProfilePage.vue', [
    [/\u81EA\uFFFD\? /g, '\u81EA\u5DF1" '],
    [/\u81F3\uFFFD\?/g, '\u81F3\u5C11'],
  ]],
  ['packages/user-module/admin/views/UserGroupsPage.vue', [
    [/\u65E5\uFFFD\? \}/g, "\u65E5\u5FD7' }"],
    [/\u4F1A\uFFFD\? \}/g, "\u4F1A\u8BDD' }"],
  ]],
];

for (const [file, replacements] of fixes) {
  let c = readFileSync(file, 'utf-8');
  const orig = c;
  for (const [p, r] of replacements) {
    c = c.replace(p, r);
  }
  if (c !== orig) {
    writeFileSync(file, c, 'utf-8');
    console.log('Fixed:', file);
  }
  const rem = (c.match(/\uFFFD/g) || []).length;
  if (rem > 0) {
    console.log('  Still:', rem, 'corrupted chars');
    const lines = c.split('\n');
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].includes('\uFFFD')) {
        console.log(`    Line ${i + 1}: ${lines[i].trim().substring(0, 100)}`);
      }
    }
  }
}
