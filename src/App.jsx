// src/App.jsx — Simplified Kamrup Tyres Shell (2 Roles: Outlet Staff & Head Office Manager)
import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import Login from './pages/Login';
import OutletDashboard from './pages/OutletDashboard';
import ManagerDashboard from './pages/ManagerDashboard';
import { INITIAL_USERS } from './services/db';

export default function App() {
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('KAMRUP_CURRENT_SESSION_V2');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    // Default to Outlet 1 for fast counter view
    return INITIAL_USERS[1];
  });

  const [activeTab, setActiveTab] = useState('pos');

  const handleLoginSuccess = (user) => {
    setCurrentUser(user);
    localStorage.setItem('KAMRUP_CURRENT_SESSION_V2', JSON.stringify(user));
    setActiveTab(user.role === 'owner' ? 'manager_console' : 'pos');
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('KAMRUP_CURRENT_SESSION_V2');
  };

  const handleSwitchUser = (user) => {
    setCurrentUser(user);
    localStorage.setItem('KAMRUP_CURRENT_SESSION_V2', JSON.stringify(user));
    setActiveTab(user.role === 'owner' ? 'manager_console' : 'pos');
  };

  useEffect(() => {
    if (currentUser) {
      setActiveTab(currentUser.role === 'owner' ? 'manager_console' : 'pos');
    }
  }, [currentUser?.role]);

  if (!currentUser) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen bg-[#F8F7F4] flex flex-col font-sans">
      <Navbar
        currentUser={currentUser}
        onSwitchUser={handleSwitchUser}
        onLogout={handleLogout}
      />

      <div className="flex-1 flex flex-col lg:flex-row">
        {currentUser.role === 'outlet' && (
          <Sidebar
            currentUser={currentUser}
            activeTab={activeTab}
            onTabSelect={setActiveTab}
          />
        )}

        <main className="flex-1 min-w-0 pb-12">
          {currentUser.role === 'outlet' ? (
            <OutletDashboard currentUser={currentUser} activeTab={activeTab} />
          ) : (
            <ManagerDashboard currentUser={currentUser} />
          )}
        </main>
      </div>
    </div>
  );
}
