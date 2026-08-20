// src/components/Sidebar.jsx — Simplified Sidebar for Outlet Staff
import React from 'react';
import { 
  ReceiptText, 
  Boxes, 
  Zap
} from 'lucide-react';

export default function Sidebar({ activeTab, onTabSelect }) {
  const navItems = [
    { id: 'pos', label: 'Tyre Sale Counter', icon: Zap, description: '3-Step quick billing' },
    { id: 'sales_history', label: 'Showroom Sales Log', icon: ReceiptText, description: 'Today & past invoices' },
    { id: 'stock_view', label: 'Live Tyre Stock', icon: Boxes, description: 'Showroom stock levels' },
  ];

  return (
    <aside className="w-full lg:w-60 bg-white border-b lg:border-b-0 lg:border-r border-stone-200 p-4 lg:min-h-[calc(100vh-4rem)] flex flex-col justify-between">
      <div>
        <div className="text-[10px] font-bold tracking-wider uppercase text-stone-400 px-3 mb-3">
          Counter Menu
        </div>
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onTabSelect(item.id)}
                className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium transition-all flex items-center space-x-3 cursor-pointer ${
                  isActive 
                    ? 'bg-stone-900 text-amber-400 shadow-md shadow-stone-900/20 font-bold' 
                    : 'text-stone-700 hover:bg-stone-100 hover:text-stone-900'
                }`}
              >
                <Icon className={`w-4 h-4 flex-shrink-0 ${isActive ? 'text-amber-400' : 'text-stone-600'}`} />
                <div className="flex-1 min-w-0">
                  <div className="truncate font-bold text-xs">{item.label}</div>
                  <div className={`text-[10px] truncate ${isActive ? 'text-stone-300' : 'text-stone-400'}`}>
                    {item.description}
                  </div>
                </div>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="hidden lg:block mt-6 pt-4 border-t border-stone-200">
        <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 text-xs text-stone-600 space-y-1">
          <div className="flex items-center space-x-1.5 text-stone-900 font-bold text-xs">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>Real-time Stock Deduct</span>
          </div>
          <p className="text-[11px] text-stone-500">
            Counter sales automatically deduct stock and sync with Head Office.
          </p>
        </div>
      </div>
    </aside>
  );
}
