import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import { TARGET_AUDIENCE_GROUP_LABEL } from '../data/initialData';

interface AudienceSelectProps {
  value: string;
  onChange: (value: string) => void;
  audienceOptions: string[];
  includeAllOption?: boolean;
  className?: string;
}

export const AudienceSelect: React.FC<AudienceSelectProps> = ({
  value,
  onChange,
  audienceOptions,
  includeAllOption = false,
  className = '',
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const standaloneAudiences = audienceOptions.filter((a) => a.startsWith('+ '));
  const groupAudiences = audienceOptions.filter((a) => !a.startsWith('+ '));

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const selectedLabel = value === 'all' ? 'Tất cả đối tượng' : value.replace(/^[+\-]\s*/, '');

  const handleSelect = (val: string) => {
    onChange(val);
    setOpen(false);
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="w-full bg-white border border-gray-300 text-gray-800 text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-[#b22222] flex items-center justify-between gap-2 text-left"
      >
        <span className="truncate">{selectedLabel}</span>
        <ChevronDown className={`w-4 h-4 text-gray-500 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute left-0 right-0 mt-1 bg-white border border-gray-200 rounded-xl shadow-xl py-1.5 z-50 max-h-72 overflow-y-auto"
        >
          {includeAllOption && (
            <button
              type="button"
              role="option"
              aria-selected={value === 'all'}
              onClick={() => handleSelect('all')}
              className={`w-full text-left px-3 py-2 text-sm flex items-center justify-between transition-colors ${
                value === 'all'
                  ? 'bg-red-50 text-[#b22222] font-semibold'
                  : 'text-gray-700 hover:bg-gray-50'
              }`}
            >
              <span>Tất cả đối tượng</span>
              {value === 'all' && <Check className="w-3.5 h-3.5 text-[#b22222] shrink-0" />}
            </button>
          )}

          {value && value !== 'all' && !audienceOptions.includes(value) && (
            <button
              type="button"
              role="option"
              aria-selected={true}
              onClick={() => handleSelect(value)}
              className="w-full text-left px-3 py-2 text-sm bg-red-50 text-[#b22222] font-semibold flex items-center justify-between"
            >
              <span>{value.replace(/^[+\-]\s*/, '')}</span>
              <Check className="w-3.5 h-3.5 text-[#b22222] shrink-0" />
            </button>
          )}

          {standaloneAudiences.map((item) => {
            const selected = value === item;
            return (
              <button
                key={item}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => handleSelect(item)}
                className={`w-full text-left px-3 py-2 text-sm flex items-center justify-between transition-colors ${
                  selected
                    ? 'bg-red-50 text-[#b22222] font-semibold'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <span>{item.replace(/^[+\-]\s*/, '')}</span>
                {selected && <Check className="w-3.5 h-3.5 text-[#b22222] shrink-0" />}
              </button>
            );
          })}

          {groupAudiences.length > 0 && (
            <div className="pt-1">
              <div className="px-3 py-1.5 text-sm text-gray-700 select-none cursor-default">
                {TARGET_AUDIENCE_GROUP_LABEL}
              </div>
              {groupAudiences.map((item) => {
                const selected = value === item;
                return (
                  <button
                    key={item}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => handleSelect(item)}
                    className={`w-full text-left pl-6 pr-3 py-1.5 text-sm flex items-center justify-between transition-colors ${
                      selected
                        ? 'bg-red-50 text-[#b22222] font-semibold'
                        : 'text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    <span>{item.replace(/^[+\-]\s*/, '')}</span>
                    {selected && <Check className="w-3.5 h-3.5 text-[#b22222] shrink-0" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
