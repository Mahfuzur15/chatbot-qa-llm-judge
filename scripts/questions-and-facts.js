// Reads questions.xlsx and knowledge-base.txt, and writes the results into the same Excel sheet.
const fs = require('node:fs');
const path = require('node:path');
const ExcelJS = require('exceljs');

const root = path.join(__dirname, '..');
const excelFile = () => path.resolve(root, process.env.EXCEL_FILE || 'questions.xlsx');

function knowledgeBase({ outdated = false } = {}) {
  const name = outdated ? 'outdated-knowledge-base.txt' : 'knowledge-base.txt';
  const file = path.join(root, name);
  const text = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '').trim() : '';
  if (!text) throw new Error(`${name} is missing or empty. Write the correct facts there.`);
  if (text.includes('\uFFFD')) throw new Error(`${name} has broken letters. Save it again with the encoding UTF-8.`);
  return text;
}

function textOf(cell) {
  const value = cell.formula !== undefined ? cell.result : cell.value;
  if (value && typeof value === 'object') return (value.richText ? value.richText.map((r) => r.text).join('') : String(value.text ?? '')).trim();
  return String(value ?? '').trim();
}

async function openSheet() {
  if (!fs.existsSync(excelFile())) throw new Error(`File not found: ${excelFile()}`);
  const book = new ExcelJS.Workbook();
  await book.xlsx.readFile(excelFile());
  const sheet = book.worksheets[0];
  const columns = {};
  sheet.getRow(1).eachCell((cell, i) => { columns[textOf(cell).toLowerCase()] = i; });
  if (!columns.query) throw new Error('The first row of the Excel sheet needs a column named "Query".');
  return { book, sheet, columns };
}

async function readQuestions() {
  const { sheet, columns } = await openSheet();
  const list = [];
  sheet.eachRow((row, n) => {
    const query = textOf(row.getCell(columns.query));
    if (n > 1 && query) list.push({ row: n, query });
  });
  if (!list.length) throw new Error('The Excel sheet has no questions. Write them in the Query column.');
  return list;
}

const COLORS = { PASS: ['FFC6EFCE', 'FF006100'], FAIL: ['FFFFC7CE', 'FF9C0006'] };
const OTHER = ['FFFFEB9C', 'FF7F6000'];

// results: [{ row, actual, result, reason }]. Returns the path of the saved file.
async function writeResults(results) {
  const { book, sheet, columns } = await openSheet();
  for (const name of ['Actual', 'Result', 'Reason']) {
    if (columns[name.toLowerCase()]) continue;
    const next = Math.max(...Object.values(columns)) + 1;
    columns[name.toLowerCase()] = next;
    sheet.getRow(1).getCell(next).value = name;
  }
  for (const item of results) {
    const row = sheet.getRow(item.row);
    for (const key of ['actual', 'result', 'reason']) {
      const cell = row.getCell(columns[key]);
      cell.value = item[key];
      // A new style object for each cell. Cells that share one would all change color together.
      cell.style = { ...cell.style, alignment: { vertical: 'top', wrapText: true } };
    }
    const [back, front] = COLORS[item.result.split(' ')[0]] || OTHER;
    const cell = row.getCell(columns.result);
    cell.style = { ...cell.style, fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: back } }, font: { bold: true, color: { argb: front } } };
  }
  try {
    await book.xlsx.writeFile(excelFile());
    return excelFile();
  } catch (err) {
    if (!['EBUSY', 'EPERM', 'EACCES'].includes(err.code)) throw err;
    const copy = path.join(root, 'reports', `results-${Date.now()}.xlsx`); // the sheet is open in Excel
    await book.xlsx.writeFile(copy);
    return copy;
  }
}

module.exports = { root, knowledgeBase, readQuestions, writeResults };
