// src/pages/Login.jsx — Simplified Login
import React, { useState } from 'react';
import { 
  Store, 
  ShieldCheck, 
  ArrowRight, 
  Lock, 
  Mail, 
  Sparkles,
  ChevronRight,
  Truck
} from 'lucide-react';
import { INITIAL_USERS, db } from '../services/db';

export default function Login({ onLoginSuccess }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    const user = db.authenticate(email, password);
    if (user) {
      onLoginSuccess(user);
    } else {
      setError('Invalid credentials. Click one of the 1-click role buttons below to enter directly.');
    }
  };

  const handleQuickLogin = (user) => {
    setEmail(user.email);
    setPassword(user.password);
    onLoginSuccess(user);
  };

  return (
    <div className="min-h-screen bg-stone-100 flex flex-col justify-between">
      
      {/* Top Bar */}
      <header className="px-6 py-4 flex items-center justify-between border-b border-stone-800 bg-stone-900 text-white shadow-md">
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-xl bg-amber-500 text-stone-950 flex items-center justify-center font-black text-sm shadow-sm">
            KT
          </div>
          <div>
            <span className="font-extrabold text-white tracking-tight text-base">KAMRUP TYRES</span>
            <span className="text-xs text-stone-400 block">Retail Enterprise & Central Depot Cloud</span>
          </div>
        </div>
        <div className="flex items-center space-x-2 text-xs text-stone-300">
          <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block animate-pulse"></span>
          <span className="hidden sm:inline">System Ready</span>
        </div>
      </header>

      {/* Main Container */}
      <div className="flex-1 max-w-5xl w-full mx-auto px-4 py-8 sm:py-12 flex flex-col lg:flex-row items-center gap-8 lg:gap-12">
        
        {/* Left Side: Tyre Visual Banner */}
        <div className="flex-1 space-y-5">
          <div className="inline-flex items-center space-x-2 px-3 py-1 bg-amber-100 border border-amber-300 rounded-full text-xs font-bold text-amber-900">
            <Sparkles className="w-3.5 h-3.5 text-amber-700" />
            <span>Streamlined Multi-Outlet Tyre System</span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-stone-900 tracking-tight leading-[1.15]">
            Simple <span className="text-amber-600">Tyre Counter POS</span> & Master Inventory
          </h1>

          <p className="text-stone-600 text-sm leading-relaxed max-w-xl">
            Choose Tyre Type ➔ Brand ➔ Size ➔ Price and enter. Instant billing, real-time inventory deductions, and automatic GST 28% accounting.
          </p>

          <div className="relative rounded-2xl overflow-hidden shadow-xl border border-stone-300 group">
            <img 
              src="/images/tyres_hero.jpg" 
              alt="Kamrup Tyres Showroom"
              className="w-full h-48 sm:h-56 object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-stone-950/85 via-stone-950/20 to-transparent flex items-end p-5 text-white">
              <div>
                <div className="flex items-center space-x-2 text-xs font-bold text-amber-400 uppercase tracking-wider">
                  <Truck className="w-3.5 h-3.5" />
                  <span>Guwahati · Dispur · Jorhat · Silchar</span>
                </div>
                <p className="text-sm font-semibold mt-0.5 text-stone-200">
                  MRF · Apollo · CEAT · Bridgestone · Michelin Authorized Dealer
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Simplified Login Card with 2 Roles */}
        <div className="w-full lg:w-[420px] bg-white rounded-2xl shadow-xl border border-stone-200 p-6 sm:p-8 space-y-6">
          
          <div>
            <h2 className="text-xl font-black text-stone-900">Sign In to Counter</h2>
            <p className="text-xs text-stone-500 mt-1">Select your role or enter login credentials</p>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
              {error}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Work Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. outlet1@kamrup.com"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-stone-50 border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 text-stone-900"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-stone-50 border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 text-stone-900"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 bg-stone-900 hover:bg-stone-800 text-amber-400 font-bold rounded-xl text-sm shadow-md active:scale-[0.98] transition-all flex items-center justify-center space-x-2 cursor-pointer"
            >
              <span>Sign In</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Instant 2-Role One-Click Buttons */}
          <div className="space-y-2 pt-4 border-t border-stone-200">
            <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 block">
              1-Click Direct Access:
            </span>

            <div className="space-y-2">
              {/* Outlet Staff Button */}
              <button
                onClick={() => handleQuickLogin(INITIAL_USERS[1])}
                className="w-full text-left p-3 rounded-xl border border-stone-200 hover:border-amber-400 hover:bg-amber-50/60 transition-all flex items-center justify-between group cursor-pointer"
              >
                <div className="flex items-center space-x-2.5">
                  <div className="p-2 bg-amber-100 text-amber-950 rounded-lg">
                    <Store className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-stone-900">Outlet Staff / Showroom Cashier</div>
                    <div className="text-[10px] text-stone-500">Fast 3-step Tyre Sale Entry & Stock View</div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-stone-400 group-hover:text-amber-600" />
              </button>

              {/* Unified Head Office / Manager Button */}
              <button
                onClick={() => handleQuickLogin(INITIAL_USERS[0])}
                className="w-full text-left p-3 rounded-xl border border-stone-200 hover:border-stone-900 hover:bg-stone-50 transition-all flex items-center justify-between group cursor-pointer"
              >
                <div className="flex items-center space-x-2.5">
                  <div className="p-2 bg-stone-900 text-amber-400 rounded-lg">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-stone-900">Head Office Master Console</div>
                    <div className="text-[10px] text-stone-500">Consolidated Sales, Stock Matrix & CA Audit</div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-stone-400 group-hover:text-stone-900" />
              </button>
            </div>
          </div>

        </div>

      </div>

      <footer className="px-6 py-4 text-center text-xs text-stone-400 border-t border-stone-200 bg-white">
        Kamrup Tyres Management System · Simplified Enterprise Edition
      </footer>

    </div>
  );
}
