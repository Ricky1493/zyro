import xlsx from 'xlsx';
const wb = xlsx.readFile('../Sample_Leads (4).xlsx');
const ws = wb.Sheets[wb.SheetNames[0]];
console.log(JSON.stringify(xlsx.utils.sheet_to_json(ws).slice(0, 5), null, 2));
