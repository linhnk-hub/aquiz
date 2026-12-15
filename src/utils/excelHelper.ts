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

  // Set column widths
  worksheet['!cols'] = [
    { wch: 6 },  // STT
    { wch: 50 }, // CÂU HỎI
    { wch: 25 }, // ĐÁP ÁN 1
    { wch: 25 }, // ĐÁP ÁN 2
    { wch: 25 }, // ĐÁP ÁN 3
    { wch: 25 }, // ĐÁP ÁN 4
    { wch: 12 }, // ĐÁP ÁN ĐÚNG
    { wch: 40 }  // TRÍCH DẪN NGUỒN CÂU HỎI
  ];

  XLSX.writeFile(workbook, `NganHangCauHoi_${examTitle.replace(/[^a-zA-Z0-9]/g, '_')}.xlsx`);
}

export function downloadSampleExcel() {
  const sampleData = [
    {
      'STT': 1,
      'CÂU HỎI': 'Theo quy định Agribank, tỷ lệ cấp tín dụng tối đa đối với một khách hàng là bao nhiêu?',
      'ĐÁP ÁN 1': '10% vốn tự có',
      'ĐÁP ÁN 2': '15% vốn tự có',
      'ĐÁP ÁN 3': '25% vốn tự có',
      'ĐÁP ÁN 4': '50% vốn tự có',
      'ĐÁP ÁN ĐÚNG': 'B',
      'TRÍCH DẪN NGUỒN CÂU HỎI': 'Luật Các TCTD và Quy chế cho vay Agribank'
    },
    {
      'STT': 2,
      'CÂU HỎI': 'Slogan chính thức của Agribank là gì?',
      'ĐÁP ÁN 1': 'Agribank - Tăng trưởng và phát triển',
      'ĐÁP ÁN 2': 'Agribank - Cùng bạn vươn xa',
      'ĐÁP ÁN 3': 'Agribank - Ngân hàng phát triển vì nông nghiệp, nông thôn',
      'ĐÁP ÁN 4': 'Agribank - Vững bước tương lai',
      'ĐÁP ÁN ĐÚNG': 'C',
      'TRÍCH DẪN NGUỒN CÂU HỎI': 'Bộ nhận diện thương hiệu Agribank'
    }
  ];

  const worksheet = XLSX.utils.json_to_sheet(sampleData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'MauCauHoi');
  XLSX.writeFile(workbook, 'Template_Nhap_Cau_Hoi_Agribank.xlsx');
}

export function parseExcelToQuestions(file: File, examId: string): Promise<Question[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const json: any[] = XLSX.utils.sheet_to_json(worksheet);

        const questions: Question[] = json.map((row, index) => {
          // Normalize column keys (case-insensitive and trim)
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

          const qText = findVal(['CÂU HỎI', 'CAU HOI', 'QUESTION']) || `Câu hỏi ${index + 1}`;
          const opt1 = findVal(['ĐÁP ÁN 1', 'DAP AN 1', 'OPT1', 'A']) || '';
          const opt2 = findVal(['ĐÁP ÁN 2', 'DAP AN 2', 'OPT2', 'B']) || '';
          const opt3 = findVal(['ĐÁP ÁN 3', 'DAP AN 3', 'OPT3', 'C']) || '';
          const opt4 = findVal(['ĐÁP ÁN 4', 'DAP AN 4', 'OPT4', 'D']) || '';
          const rawCorrect = String(findVal(['ĐÁP ÁN ĐÚNG', 'DAP AN DUNG', 'CORRECT']) || 'A').trim().toUpperCase();
          const explanation = String(findVal(['TRÍCH DẪN', 'NGUỒN', 'GIẢI THÍCH', 'EXPLANATION']) || 'Theo quy định nghiệp vụ Agribank');

          let correctIndex = 0;
          if (rawCorrect.includes('B') || rawCorrect === '2') correctIndex = 1;
          else if (rawCorrect.includes('C') || rawCorrect === '3') correctIndex = 2;
          else if (rawCorrect.includes('D') || rawCorrect === '4') correctIndex = 3;

          return {
            id: `q_import_${Date.now()}_${index}`,
            examId,
            stt: Number(row['STT'] || row['stt'] || index + 1),
            question: String(qText),
            options: [String(opt1), String(opt2), String(opt3), String(opt4)],
            correctAnswer: correctIndex,
            explanation,
            category: 'Nghiệp vụ chung',
            difficulty: 'Trung bình'
          };
        });

        resolve(questions);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = (error) => reject(error);
    reader.readAsArrayBuffer(file);
  });
}
