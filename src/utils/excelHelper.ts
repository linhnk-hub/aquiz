import * as XLSX from 'xlsx';
import { Question } from '../types';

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

        const json: any[] = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
        
        // Find header row index
        let headerRowIdx = 0;
        for (let i = 0; i < Math.min(json.length, 5); i++) {
          const rowStr = JSON.stringify(json[i]).toUpperCase();
          if (rowStr.includes('CÂU HỎI') || rowStr.includes('CAU HOI') || rowStr.includes('QUESTION')) {
            headerRowIdx = i;
            break;
          }
        }

        const rowsObj: any[] = XLSX.utils.sheet_to_json(worksheet, { range: headerRowIdx });

        const questions: Question[] = rowsObj.map((row, index) => {
          const keys = Object.keys(row);
          const findVal = (possibleNames: string[]) => {
            for (const key of keys) {
              const cleaned = key.trim().toUpperCase();
              if (possibleNames.some(p => cleaned.includes(p))) {
                return row[key];
              }
            }
            return '';
          };

          const qText = String(findVal(['CÂU HỎI', 'CAU HOI', 'QUESTION']) || `Câu hỏi ${index + 1}`).trim().slice(0, 4000);
          const opt1 = String(findVal(['ĐÁP ÁN 1', 'DAP AN 1', 'OPT1', 'A']) || '').trim().slice(0, 1000);
          const opt2 = String(findVal(['ĐÁP ÁN 2', 'DAP AN 2', 'OPT2', 'B']) || '').trim().slice(0, 1000);
          const opt3 = String(findVal(['ĐÁP ÁN 3', 'DAP AN 3', 'OPT3', 'C']) || '').trim().slice(0, 1000);
          const opt4 = String(findVal(['ĐÁP ÁN 4', 'DAP AN 4', 'OPT4', 'D']) || '').trim().slice(0, 1000);
          const rawCorrect = String(findVal(['ĐÁP ÁN ĐÚNG', 'DAP AN DUNG', 'CORRECT']) || 'A').trim().toUpperCase();
          const explanation = String(findVal(['TRÍCH DẪN', 'NGUỒN', 'GIẢI THÍCH', 'EXPLANATION']) || 'Theo quy định nghiệp vụ').trim().slice(0, 4000);
          const valStt = findVal(['STT']);
          const rawStt = valStt !== '' && valStt !== undefined && !isNaN(Number(valStt)) ? Number(valStt) : (index + 1);
          const stt = Number.isInteger(rawStt) && rawStt > 0 && rawStt <= 20000 ? rawStt : (index + 1);

          let correctIndex = 0;
          if (rawCorrect.includes('B') || rawCorrect === '2') correctIndex = 1;
          else if (rawCorrect.includes('C') || rawCorrect === '3') correctIndex = 2;
          else if (rawCorrect.includes('D') || rawCorrect === '4') correctIndex = 3;

          return {
            id: `q_import_${Date.now()}_${index}`,
            examId,
            examPeriodId,
            stt,
            question: qText || `Câu hỏi ${index + 1}`,
            options: [opt1, opt2, opt3, opt4] as [string, string, string, string],
            correctAnswer: correctIndex,
            explanation,
            category: 'Nghiệp vụ chung',
            difficulty: 'Trung bình' as 'Dễ' | 'Trung bình' | 'Khó'
          };
        }).filter(q => q.question && q.question !== 'Câu hỏi').sort((a, b) => a.stt - b.stt);

        resolve({ questions, extractedTitle });
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = (error) => reject(error);
    reader.readAsArrayBuffer(file);
  });
}
