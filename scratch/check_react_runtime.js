const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, '../frontend/src');

function getAllFiles(dir, fileList = []) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const filePath = path.join(dir, file);
    if (fs.statSync(filePath).isDirectory()) {
      getAllFiles(filePath, fileList);
    } else if (file.endsWith('.js') || file.endsWith('.jsx')) {
      fileList.push(filePath);
    }
  }
  return fileList;
}

const allFiles = getAllFiles(srcDir);
console.log(`Found ${allFiles.length} JS/JSX files in frontend/src`);

let errorCount = 0;

for (const filePath of allFiles) {
  const content = fs.readFileSync(filePath, 'utf8');
  const relativePath = path.relative(srcDir, filePath);
  
  // Check for common error patterns:
  // 1. Importing non-existent files
  const importRegex = /from\s+['"]([^'"]+)['"]/g;
  let match;
  while ((match = importRegex.exec(content)) !== null) {
    const importPath = match[1];
    if (importPath.startsWith('.')) {
      const resolvedDir = path.dirname(filePath);
      let targetPath = path.resolve(resolvedDir, importPath);
      
      // Try extensions
      let exists = fs.existsSync(targetPath) && fs.statSync(targetPath).isFile();
      if (!exists) {
        if (fs.existsSync(targetPath + '.jsx')) targetPath = targetPath + '.jsx';
        else if (fs.existsSync(targetPath + '.js')) targetPath = targetPath + '.js';
        else if (fs.existsSync(path.join(targetPath, 'index.jsx'))) targetPath = path.join(targetPath, 'index.jsx');
        else if (fs.existsSync(path.join(targetPath, 'index.js'))) targetPath = path.join(targetPath, 'index.js');
        
        exists = fs.existsSync(targetPath) && fs.statSync(targetPath).isFile();
      }
      
      if (!exists) {
        console.error(`❌ BROKEN IMPORT in [${relativePath}]: cannot resolve '${importPath}'`);
        errorCount++;
      }
    }
  }

  // 2. Default export presence if file contains export default
  if (!content.includes('export default') && !content.includes('export {') && !content.includes('export const')) {
    console.warn(`⚠️ Warning: No exports found in [${relativePath}]`);
  }
}

if (errorCount === 0) {
  console.log('✅ ALL Frontend file imports & paths resolved cleanly! 0 broken imports found.');
} else {
  console.error(`❌ Found ${errorCount} broken import(s).`);
  process.exit(1);
}
