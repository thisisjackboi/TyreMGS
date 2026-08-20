// src/components/Navbar.jsx — Subtle Slate Navbar
import React, { useState } from 'react';
import { 
  Building2, 
  Store, 
  LogOut, 
  ChevronDown, 
  ArrowRightLeft, 
  CheckCircle2, 
  ShieldCheck 
} from 'lucide-react';
import { INITIAL_USERS, db } from '../services/db';

export default function Navbar({ currentUser, onSwitchUser, onLogout }) {
  const [showRoleMenu, setShowRoleMenu] = useState(false);

  const outlets = db.getOutlets();
  const assignedOutlet = currentUser.outletIds?.length > 0 
    ? outlets.find(o => o.id === currentUser.outletIds[0]) 
    : null;

  return (
    <header className="sticky top-0 z-40 bg-slate-900 text-slate-100 border-b border-slate-800 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-15">
          
          {/* Brand */}
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-slate-800 border border-slate-700 text-amber-400 flex items-center justify-center font-bold tracking-wider text-sm shadow-xs">
              KT
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-bold text-white text-base tracking-tight font-sans">KAMRUP TYRES</span>
                <span className="text-[10px] uppercase font-semibold px-2 py-0.5 bg-slate-800 text-slate-300 rounded-md border border-slate-700">
                  Enterprise
                </span>
              </div>
            </div>
          </div>

          {/* Center Context Pill */}
          <div className="hidden md:flex items-center space-x-2">
            {assignedOutlet ? (
              <div className="flex items-center space-x-2 bg-slate-800/80 px-3 py-1 rounded-lg border border-slate-700 text-xs">
                <Store className="w-3.5 h-3.5 text-amber-400" />
                <span className="text-slate-400">Showroom:</span>
                <span className="font-semibold text-slate-200">{assignedOutlet.name}</span>
              </div>
            ) : (
              <div className="flex items-center space-x-2 bg-slate-800/80 px-3 py-1 rounded-lg border border-slate-700 text-xs">
                <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-slate-400">Console:</span>
                <span className="font-semibold text-slate-200">Head Office Master View</span>
              </div>
            )}
          </div>

          {/* Right Side Switcher & Profile */}
          <div className="flex items-center space-x-2.5">
            
            {/* Quick 1-Click Role Switcher */}
            <div className="relative">
              <button 
                onClick={() => setShowRoleMenu(!showRoleMenu)}
                className="flex items-center space-x-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 transition-colors cursor-pointer"
              >
                <ArrowRightLeft className="w-3.5 h-3.5 text-slate-400" />
                <span>Switch View</span>
                <ChevronDown className="w-3 h-3 text-slate-400" />
              </button>

              {showRoleMenu && (
                <div className="absolute right-0 mt-2 w-72 bg-white text-slate-900 rounded-xl shadow-xl border border-slate-200 py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                  <div className="px-3 py-1.5 border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Quick Role Selector
                  </div>
                  {INITIAL_USERS.map((user) => {
                    const isSelected = user.id === currentUser.id;
                    return (
                      <button
                        key={user.id}
                        onClick={() => {
                          onSwitchUser(user);
                          setShowRoleMenu(false);
                        }}
                        className={`w-full text-left px-3 py-2.5 flex items-center justify-between hover:bg-slate-50 text-xs transition-colors cursor-pointer ${isSelected ? 'bg-slate-100 font-bold' : ''}`}
                      >
                        <div className="flex items-center space-x-2.5">
                          <div className={`p-1.5 rounded-lg text-xs font-bold ${user.role === 'owner' ? 'bg-slate-800 text-amber-300' : 'bg-slate-200 text-slate-800'}`}>
                            {user.avatar}
                          </div>
                          <div>
                            <div className="font-bold text-slate-900">{user.name.split(' (')[0]}</div>
                            <div className="text-[11px] text-slate-500">{user.roleBadge}</div>
                          </div>
                        </div>
                        {isSelected && <CheckCircle2 className="w-4 h-4 text-slate-800" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Profile & Logout */}
            <div className="flex items-center space-x-2 pl-2 border-l border-slate-800">
              <div className="w-7 h-7 rounded-full bg-slate-800 border border-slate-700 text-amber-400 flex items-center justify-center text-xs font-bold">
                {currentUser.avatar || 'KT'}
              </div>

              <button 
                onClick={onLogout}
                className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                title="Sign Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>

          </div>

        </div>
      </div>
    </header>
  );
}
