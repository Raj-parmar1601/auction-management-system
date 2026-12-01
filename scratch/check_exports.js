const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '../frontend/src/services/backendConnection.js');
const content = fs.readFileSync(filePath, 'utf8');

// Find all `export const foo = ...` or `export function foo...` or `const foo = ...`
const definedSymbols = new Set();

const exportConstRegex = /export\s+(?:const|let|var|function|async\s+function)\s+([a-zA-Z0-9_$]+)/g;
let match;
while ((match = exportConstRegex.exec(content)) !== null) {
  definedSymbols.add(match[1]);
}

const constRegex = /(?:const|let|var|function)\s+([a-zA-Z0-9_$]+)\s*=/g;
while ((match = constRegex.exec(content)) !== null) {
  definedSymbols.add(match[1]);
}

// Find export default { ... }
const defaultExportMatch = content.match(/export\s+default\s+\{([^}]+)\}/s);

if (!defaultExportMatch) {
  console.error('Could not find export default { ... }');
  process.exit(1);
}

const exportDefaultBody = defaultExportMatch[1];
const items = exportDefaultBody.split(',').map(s => s.trim()).filter(Boolean);

console.log(`Checking ${items.length} items in export default...`);

const missing = [];
for (const item of items) {
  // Ignore comments or complex expressions if any
  const cleanItem = item.split(':')[0].trim();
  if (cleanItem && !definedSymbols.has(cleanItem)) {
    missing.push(cleanItem);
  }
}

if (missing.length > 0) {
  console.error('❌ MISSING SYMBOLS in backendConnection.js export default:');
  missing.forEach(m => console.error(`  - ${m}`));
} else {
  console.log('✅ ALL symbols in export default are defined in backendConnection.js!');
}
