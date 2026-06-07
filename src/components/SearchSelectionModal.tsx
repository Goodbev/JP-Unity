import React, { useState } from 'react';
import { Search, X } from 'lucide-react';

interface SearchSelectionModalProps<T> {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  items: T[];
  searchFields: (keyof T)[];
  displayFields: {
    label: string;
    key: keyof T;
    render?: (val: any, item: T) => React.ReactNode;
  }[];
  onSelect: (item: T) => void;
}

export default function SearchSelectionModal<T extends { id: string }>({
  isOpen,
  onClose,
  title,
  items,
  searchFields,
  displayFields,
  onSelect,
}: SearchSelectionModalProps<T>) {
  const [searchTerm, setSearchTerm] = useState('');

  if (!isOpen) return null;

  const filteredItems = items.filter((item) => {
    if (!searchTerm.trim()) return true;
    return searchFields.some((field) => {
      const val = item[field];
      if (typeof val === 'string') {
        return val.toLowerCase().includes(searchTerm.toLowerCase());
      }
      return false;
    });
  });

  return (
    <div className="fixed inset-0 bg-slate-950/65 flex items-center justify-center z-50 p-4 animate-fade-in backdrop-blur-sm">
      <div className="bg-white rounded-xl border border-slate-100 shadow-2xl max-w-2xl w-full flex flex-col max-h-[85vh] overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-900 text-white">
          <div className="flex items-center gap-2">
            <Search size={18} className="text-sky-400" />
            <h3 className="font-semibold text-base font-sans tracking-tight">{title}</h3>
          </div>
          <button
            onClick={onClose}
            type="button"
            className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Search Input */}
        <div className="p-4 border-b border-slate-100 bg-slate-50 flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 text-slate-400" size={16} />
            <input
              type="text"
              autoFocus
              placeholder="พิมพ์คำค้นหา (เช่น ชื่อ, รหัส, เบอร์โทร)..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-lg py-2 pl-9 pr-4 text-sm focus:outline-none focus:border-sky-500 font-sans"
            />
          </div>
        </div>

        {/* Results Container */}
        <div className="flex-1 overflow-y-auto p-2">
          {filteredItems.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-sm">
              ไม่พบข้อมูลที่ค้นหา
            </div>
          ) : (
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-slate-500 uppercase font-semibold">
                  {displayFields.map((field, idx) => (
                    <th key={idx} className="p-2.5">
                      {field.label}
                    </th>
                  ))}
                  <th className="p-2.5 text-center">เลือก</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-600">
                {filteredItems.map((item) => (
                  <tr
                    key={item.id}
                    onClick={() => {
                      onSelect(item);
                      onClose();
                    }}
                    className="hover:bg-sky-50/50 cursor-pointer transition-colors"
                  >
                    {displayFields.map((field, idx) => (
                      <td key={idx} className="p-2.5 font-sans">
                        {field.render
                          ? field.render(item[field.key], item)
                          : (item[field.key] as any) || '-'}
                      </td>
                    ))}
                    <td className="p-2.5 text-center">
                      <button
                        type="button"
                        className="bg-sky-500 hover:bg-sky-600 text-white px-2.5 py-1 rounded text-[10px] font-bold tracking-wide transition-colors cursor-pointer"
                      >
                        เลือก
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer */}
        <div className="p-3 bg-slate-50 border-t border-slate-100 flex justify-between items-center text-[11px] text-slate-500">
          <span>แสดงทั้งหมด {filteredItems.length} รายการ</span>
          <button
            onClick={onClose}
            type="button"
            className="text-slate-600 hover:text-slate-800 font-semibold cursor-pointer"
          >
            ปิดหน้าต่าง
          </button>
        </div>
      </div>
    </div>
  );
}
