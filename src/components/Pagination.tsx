import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  currentPage: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  accent?: 'red' | 'green';
}

const getVisiblePages = (current: number, total: number): (number | 'ellipsis-left' | 'ellipsis-right')[] => {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  const pages: (number | 'ellipsis-left' | 'ellipsis-right')[] = [1];

  if (current > 3) {
    pages.push('ellipsis-left');
  }

  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let i = start; i <= end; i++) {
    pages.push(i);
  }

  if (current < total - 2) {
    pages.push('ellipsis-right');
  }

  pages.push(total);
  return pages;
};

export const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalItems,
  pageSize,
  onPageChange,
  accent = 'red',
}) => {
  const totalPages = Math.ceil(totalItems / pageSize);
  if (totalItems <= pageSize || totalPages <= 1) return null;

  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startItem = (safePage - 1) * pageSize + 1;
  const endItem = Math.min(totalItems, safePage * pageSize);
  const visiblePages = getVisiblePages(safePage, totalPages);

  const activeBtnClass =
    accent === 'green'
      ? 'bg-[#006837] text-white border-[#006837]'
      : 'bg-[#b22222] text-white border-[#b22222]';
  const hoverBtnClass =
    accent === 'green'
      ? 'hover:border-emerald-300 hover:bg-emerald-50 hover:text-[#006837]'
      : 'hover:border-red-300 hover:bg-red-50 hover:text-[#b22222]';

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-gray-100">
      <div className="text-xs text-gray-500 font-medium">
        Hiển thị <span className="font-bold text-gray-800">{startItem}</span>–
        <span className="font-bold text-gray-800">{endItem}</span> /{' '}
        <span className="font-bold text-gray-800">{totalItems}</span>
      </div>

      <div className="flex items-center gap-1.5 flex-wrap justify-center">
        <button
          type="button"
          onClick={() => onPageChange(safePage - 1)}
          disabled={safePage === 1}
          aria-label="Trang trước"
          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white text-xs font-bold text-gray-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
            safePage > 1 ? hoverBtnClass : ''
          }`}
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Trước</span>
        </button>

        {visiblePages.map((item) => {
          if (item === 'ellipsis-left' || item === 'ellipsis-right') {
            return (
              <span key={item} className="px-1.5 text-xs text-gray-400 select-none">
                ...
              </span>
            );
          }

          const isActive = item === safePage;
          return (
            <button
              key={item}
              type="button"
              onClick={() => onPageChange(item)}
              aria-current={isActive ? 'page' : undefined}
              className={`min-w-[32px] h-8 px-2 rounded-lg border text-xs font-bold transition-colors ${
                isActive
                  ? activeBtnClass
                  : `bg-white border-gray-200 text-gray-700 ${hoverBtnClass}`
              }`}
            >
              {item}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => onPageChange(safePage + 1)}
          disabled={safePage === totalPages}
          aria-label="Trang sau"
          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white text-xs font-bold text-gray-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
            safePage < totalPages ? hoverBtnClass : ''
          }`}
        >
          <span className="hidden sm:inline">Sau</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
