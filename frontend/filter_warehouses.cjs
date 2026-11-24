const fs = require('fs');
const path = require('path');

const dir = 'e:/W2WW/Projects/Zyro/frontend/src/pages/inventory/';
const files = [
  'OpeningStockPage.jsx',
  'StockLedgerPage.jsx',
  'StockReservationPage.jsx',
  'StockAdjustmentPage.jsx',
  'SerialNumbersPage.jsx',
  'StockTransferFormPage.jsx',
  'BatchTrackingPage.jsx',
  'WarehouseFormPage.jsx'
];

files.forEach(file => {
  const p = path.join(dir, file);
  if (fs.existsSync(p)) {
    let content = fs.readFileSync(p, 'utf8');
    content = content.replace(/setWarehouses\(res\.data\.data\.items\s*\|\|\s*\[\]\)/g, "setWarehouses((res.data.data.items || []).filter(w => w.status !== 'Inactive'))");
    fs.writeFileSync(p, content);
    console.log('Updated ' + file);
  }
});
