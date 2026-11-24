const fs = require('fs');

const path = 'Phase2CrmControllers.cs';
let content = fs.readFileSync(path, 'utf8');

content = content.replace(/new LogAuditEventDto\s*\{\s*Action =/g, 'new LogAuditEventDto\r\n            {\r\n                UserId = GetUserId(),\r\n                UserName = User.FindFirst(ClaimTypes.Name)?.Value ?? "System",\r\n                Action =');

fs.writeFileSync(path, content, 'utf8');
console.log('Fixed LogAsync calls');
