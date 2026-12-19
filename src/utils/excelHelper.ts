import * as XLSX from 'xlsx';
import { Question } from '../types';

function normalizeHeader(value: unknown): string {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'D')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, ' ')
    .trim();
}

function matchOptionColumn(norm: string, index: 1 | 2 | 3 | 4): boolean {
  const letters = ['A', 'B', 'C', 'D'];
  const letter = letters[index - 1];
  const num = String(index);

  if (!norm || norm.includes('DUNG') || norm.includes('CORRECT') || norm.includes('KET QUA')) {
    return false;
  }

  // Exact single letter or digit
  if (norm === letter || norm === num) return true;

  // Common Vietnamese and English header formats for option columns
  const exactMatches = [
    `DAP AN ${num}`,
    `DAP AN ${letter}`,
    `DAP AN SO ${num}`,
    `CAU TRA LOI ${num}`,
    `CAU TRA LOI ${letter}`,
    `TRA LOI ${num}`,
    `TRA LOI ${letter}`,
    `PHUONG AN ${num}`,
    `PHUONG AN ${letter}`,
    `LUA CHON ${num}`,
    `LUA CHON ${letter}`,
    `OPT ${num}`,
    `OPT${num}`,
    `OPT ${letter}`,
    `OPT${letter}`,
    `OPTION ${num}`,
    `OPTION ${letter}`,
    `ANSWER ${num}`,
    `ANSWER ${letter}`,
    `CHOICE ${num}`,
    `CHOICE ${letter}`,
  ];
  if (exactMatches.includes(norm)) return true;

  // Starts with exact pattern like "DAP AN 1 ..." or "PHUONG AN A ..."
  const prefixRegex = new RegExp(
    `^(DAP AN|CAU TRA LOI|TRA LOI|PHUONG AN|LUA CHON|OPT|OPTION|ANSWER|CHOICE)\\s*(SO\\s*)?(${num}|${letter})(\\b|$)`
  );
  return prefixRegex.test(norm);
}

function parseCorrectAnswer(raw: unknown): number {
  const norm = normalizeHeader(raw);
  if (!norm) return 0;

  if (norm === 'A' || norm === '1') return 0;
  if (norm === 'B' || norm === '2') return 1;
  if (norm === 'C' || norm === '3') return 2;
  if (norm === 'D' || norm === '4') return 3;

  const stripped = norm
    .replace(/^(DAP AN|LUA CHON|PHUONG AN|CAU TRA LOI|TRA LOI|OPTION|ANSWER|CAU)\s*(SO\s*)?/, '')
    .trim();

  if (stripped === 'A' || stripped === '1') return 0;
  if (stripped === 'B' || stripped === '2') return 1;
  if (stripped === 'C' || stripped === '3') return 2;
  if (stripped === 'D' || stripped === '4') return 3;

  const firstToken = stripped.split(' ')[0];
  if (firstToken === 'A' || firstToken === '1') return 0;
  if (firstToken === 'B' || firstToken === '2') return 1;
  if (firstToken === 'C' || firstToken === '3') return 2;
  if (firstToken === 'D' || firstToken === '4') return 3;

  return 0;
}

export function exportQuestionsToExcel(questions: Question[], examTitle: string) {
  const data = questions.map((q, index) => ({
    'STT': q.stt || index + 1,
    'CÂU HỎI': q.question,
    'ĐÁP ÁN 1': q.options[0] || '',
    'ĐÁP ÁN 2': q.options[1] || '',
    'ĐÁP ÁN 3': q.options[2] || '',
    'ĐÁP ÁN 4': q.options[3] || '',
    'ĐÁP ÁN ĐÚNG': ['A', 'B', 'C', 'D'][q.correctAnswer] || 'A',
    'TRÍCH DẪN NGUỒN CÂU HỎI': q.explanation || ''
  }));

  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Danh sách câu hỏi');

  worksheet['!cols'] = [
    { wch: 6 },
    { wch: 50 },
    { wch: 25 },
    { wch: 25 },
    { wch: 25 },
    { wch: 25 },
    { wch: 12 },
    { wch: 40 }
  ];

  XLSX.writeFile(workbook, `NganHangCauHoi_${examTitle.replace(/[^a-zA-Z0-9]/g, '_')}.xlsx`);
}

export function downloadSampleExcel() {
  const sampleData = [
    {
      'STT': 1,
      'CÂU HỎI': 'Theo quy định, tỷ lệ cấp tín dụng tối đa đối với một khách hàng là bao nhiêu?',
      'ĐÁP ÁN 1': '10% vốn tự có',
      'ĐÁP ÁN 2': '15% vốn tự có',
      'ĐÁP ÁN 3': '25% vốn tự có',
      'ĐÁP ÁN 4': '50% vốn tự có',
      'ĐÁP ÁN ĐÚNG': 'B',
      'TRÍCH DẪN NGUỒN CÂU HỎI': 'Luật Các TCTD và Quy chế cho vay'
    },
    {
      'STT': 2,
      'CÂU HỎI': 'Slogan chính thức của thương hiệu là gì?',
      'ĐÁP ÁN 1': 'Tăng trưởng và phát triển',
      'ĐÁP ÁN 2': 'Cùng bạn vươn xa',
      'ĐÁP ÁN 3': 'Ngân hàng phát triển vì nông nghiệp, nông thôn',
      'ĐÁP ÁN 4': 'Vững bước tương lai',
      'ĐÁP ÁN ĐÚNG': 'C',
      'TRÍCH DẪN NGUỒN CÂU HỎI': 'Bộ nhận diện thương hiệu'
    }
  ];

  const worksheet = XLSX.utils.json_to_sheet(sampleData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'MauCauHoi');
  XLSX.writeFile(workbook, 'Template_Nhap_Cau_Hoi.xlsx');
}

export interface ParseResult {
  questions: Question[];
  extractedTitle: string;
}

export function parseExcelToQuestions(file: File, examId: string, examPeriodId?: string): Promise<ParseResult> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];

        // Attempt to extract title/subject from top cells A1 or A2 if present
        let extractedTitle = firstSheetName;
        const cellA1 = worksheet['A1'] ? String(worksheet['A1'].v) : '';
        const cellA2 = worksheet['A2'] ? String(worksheet['A2'].v) : '';
        if (cellA1 && cellA1.length > 5 && !cellA1.includes('STT') && !cellA1.includes('CÂU')) {
          extractedTitle = cellA1;
        } else if (cellA2 && cellA2.length > 5) {
          extractedTitle = cellA2;
        }

        // Always read as 2D array with defval: '' so empty cells never shift or vanish
        const rows: any[][] = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });

        // Find header row index within the first 10 rows
        let headerRowIdx = 0;
        for (let i = 0; i < Math.min(rows.length, 10); i++) {
          const joined = (rows[i] || []).map(normalizeHeader).join(' | ');
          if (joined.includes('CAU HOI') || joined.includes('QUESTION')) {
            headerRowIdx = i;
            break;
          }
        }

        const headerRow = (rows[headerRowIdx] || []).map(normalizeHeader);
        const claimed = new Set<number>();

        const claimFirst = (predicate: (norm: string) => boolean): number => {
          const idx = headerRow.findIndex((norm, colIdx) => !claimed.has(colIdx) && norm && predicate(norm));
          if (idx !== -1) claimed.add(idx);
          return idx;
        };

        // 1. Identify non-option columns first so they can never be confused with option columns
        const sttCol = claimFirst((n) => n === 'STT' || n === 'SO THU TU' || n === 'NO');
        const questionCol = claimFirst(
          (n) => n === 'CAU HOI' || n === 'NOI DUNG CAU HOI' || n.includes('CAU HOI') || n.includes('QUESTION')
        );
        const correctCol = claimFirst(
          (n) =>
            n.includes('DAP AN DUNG') ||
            n.includes('CORRECT') ||
            n.includes('KET QUA') ||
            n === 'DAP AN' ||
            n === 'ANSWER KEY'
        );
        const explanationCol = claimFirst(
          (n) =>
            n.includes('TRICH DAN') ||
            n.includes('NGUON') ||
            n.includes('GIAI THICH') ||
            n.includes('EXPLANATION') ||
            n.includes('CAN CU') ||
            n === 'GHI CHU'
        );

        // 2. Identify each answer option column strictly without loose single-letter substring fallback
        const optCols: [number, number, number, number] = [
          claimFirst((n) => matchOptionColumn(n, 1)),
          claimFirst((n) => matchOptionColumn(n, 2)),
          claimFirst((n) => matchOptionColumn(n, 3)),
          claimFirst((n) => matchOptionColumn(n, 4)),
        ];

        const cellStr = (row: any[], colIdx: number, maxLen = 4000): string => {
          if (colIdx < 0 || colIdx >= row.length) return '';
          const val = row[colIdx];
          if (val === null || val === undefined) return '';
          return String(val).trim().slice(0, maxLen);
        };

        const timestamp = Date.now();
        const questions: Question[] = [];

        for (let r = headerRowIdx + 1; r < rows.length; r++) {
          const row = rows[r] || [];
          const qText = cellStr(row, questionCol, 4000);
          // Skip completely empty rows or rows without question text
          if (!qText) continue;

          const opt1 = cellStr(row, optCols[0], 1000);
          const opt2 = cellStr(row, optCols[1], 1000);
          const opt3 = cellStr(row, optCols[2], 1000);
          const opt4 = cellStr(row, optCols[3], 1000);

          const rawCorrectVal = correctCol >= 0 ? row[correctCol] : '';
          const correctIndex = parseCorrectAnswer(rawCorrectVal);
          const explanation = cellStr(row, explanationCol, 4000);

          const valStt = sttCol >= 0 ? row[sttCol] : '';
          const fallbackStt = questions.length + 1;
          const parsedStt = valStt !== '' && valStt !== undefined && !isNaN(Number(valStt)) ? Number(valStt) : fallbackStt;
          const stt = Number.isInteger(parsedStt) && parsedStt > 0 && parsedStt <= 20000 ? parsedStt : fallbackStt;

          questions.push({
            id: `q_import_${timestamp}_${questions.length}`,
            examId,
            examPeriodId,
            stt,
            question: qText,
            options: [opt1, opt2, opt3, opt4] as [string, string, string, string],
            correctAnswer: correctIndex,
            explanation,
            category: 'Nghiệp vụ chung',
            difficulty: 'Trung bình' as 'Dễ' | 'Trung bình' | 'Khó'
          });
        }

        questions.sort((a, b) => (a.stt ?? 0) - (b.stt ?? 0));
        resolve({ questions, extractedTitle });
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = (error) => reject(error);
    reader.readAsArrayBuffer(file);
  });
}
