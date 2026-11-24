const fs = require('fs');
const path = require('path');

const dir = 'e:/W2WW/Projects/Zyro/frontend/src/pages/commerce';
const files = fs.readdirSync(dir);

for (const file of files) {
  if (file.endsWith('.jsx')) {
    const filePath = path.join(dir, file);
    let content = fs.readFileSync(filePath, 'utf8');
    
    // Pattern: const currentCompany = user ? { id: user.companyId } : null;
    if (content.includes('const currentCompany = user ? { id: user.companyId } : null;')) {
      content = content.replace(
        'const currentCompany = user ? { id: user.companyId } : null;',
        'const companyId = user?.companyId;\n  const currentCompany = companyId ? { id: companyId } : null;'
      );
      
      // Replace [dispatch, currentCompany, ...] with [dispatch, companyId, ...]
      content = content.replace(
        /\[dispatch, currentCompany(.*?)\]/g,
        '[dispatch, companyId$1]'
      );
      
      // Also for DealerFormPage etc
      content = content.replace(
        /\[isEdit, currentCompany\]/g,
        '[isEdit, companyId]'
      );
      
      fs.writeFileSync(filePath, content);
      console.log(`Fixed ${file}`);
    }
  }
}
