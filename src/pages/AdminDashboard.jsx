// src/pages/AdminDashboard.jsx
import React, { useState } from 'react';
import { 
  Building2, 
  Users, 
  Plus, 
  ShieldCheck, 
  Trash2, 
  Edit3, 
  CheckCircle2, 
  Store, 
  Boxes, 
  Phone, 
  Mail, 
  MapPin, 
  Car
} from 'lucide-react';
import { db, formatINR } from '../services/db';

export default function AdminDashboard({ currentUser, activeTab }) {
  const [outlets, setOutlets] = useState(db.getOutlets());
  const [users, setUsers] = useState(db.getUsers());
  const [notification, setNotification] = useState('');

  // Outlet Modal
  const [showOutletModal, setShowOutletModal] = useState(false);
  const [editingOutlet, setEditingOutlet] = useState(null);
  const [outletName, setOutletName] = useState('');
  const [outletCity, setOutletCity] = useState('');
  const [outletAddress, setOutletAddress] = useState('');
  const [outletPhone, setOutletPhone] = useState('');
  const [outletGstin, setOutletGstin] = useState('');
  const [outletManager, setOutletManager] = useState('');

  // User Modal
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [userPassword, setUserPassword] = useState('pass123');
  const [userRole, setUserRole] = useState('outlet_manager');
  const [userOutletId, setUserOutletId] = useState(outlets[0]?.id || 'out_1');

  // Open Outlet Modal
  const handleOpenOutletModal = (out = null) => {
    if (out) {
      setEditingOutlet(out);
      setOutletName(out.name);
      setOutletCity(out.city);
      setOutletAddress(out.address);
      setOutletPhone(out.phone);
      setOutletGstin(out.gstin);
      setOutletManager(out.manager);
    } else {
      setEditingOutlet(null);
      setOutletName('');
      setOutletCity('Tezpur');
      setOutletAddress('');
      setOutletPhone('+91 94354 00000');
      setOutletGstin('18AAECK4491D1Z8');
      setOutletManager('');
    }
    setShowOutletModal(true);
  };

  // Save Outlet
  const handleSaveOutlet = (e) => {
    e.preventDefault();
    if (!outletName || !outletCity) {
      alert('Hub Name and City are required.');
      return;
    }

    if (editingOutlet) {
      db.updateOutlet(editingOutlet.id, {
        name: outletName,
        city: outletCity,
        address: outletAddress,
        phone: outletPhone,
        gstin: outletGstin,
        manager: outletManager
      });
      setNotification(`Tyre Hub "${outletName}" updated successfully.`);
    } else {
      db.addOutlet({
        name: outletName,
        city: outletCity,
        address: outletAddress,
        phone: outletPhone,
        gstin: outletGstin,
        manager: outletManager
      });
      setNotification(`New Tyre Hub "${outletName}" added to network.`);
    }

    setOutlets(db.getOutlets());
    setShowOutletModal(false);
  };

  // Delete Outlet
  const handleDeleteOutlet = (id, name) => {
    if (confirm(`Remove Tyre Hub "${name}"?`)) {
      db.deleteOutlet(id);
      setOutlets(db.getOutlets());
      setNotification(`Tyre Hub "${name}" removed.`);
    }
  };

  // Open User Modal
  const handleOpenUserModal = (u = null) => {
    if (u) {
      setEditingUser(u);
      setUserName(u.name);
      setUserEmail(u.email);
      setUserPassword(u.password);
      setUserRole(u.role);
      setUserOutletId(u.outletIds?.[0] || outlets[0]?.id || '');
    } else {
      setEditingUser(null);
      setUserName('');
      setUserEmail('');
      setUserPassword('staff123');
      setUserRole('outlet_manager');
      setUserOutletId(outlets[0]?.id || 'out_1');
    }
    setShowUserModal(true);
  };

  // Save User
  const handleSaveUser = (e) => {
    e.preventDefault();
    if (!userName || !userEmail) {
      alert('Name and Email are required.');
      return;
    }

    const payload = {
      name: userName,
      email: userEmail,
      password: userPassword,
      role: userRole,
      outletIds: userRole === 'outlet_manager' ? [userOutletId] : []
    };

    if (editingUser) {
      db.updateUser(editingUser.id, payload);
      setNotification(`User account for "${userName}" updated.`);
    } else {
      db.addUser(payload);
      setNotification(`New staff login created for "${userName}".`);
    }

    setUsers(db.getUsers());
    setShowUserModal(false);
  };

  // Delete User
  const handleDeleteUser = (id, name) => {
    if (confirm(`Remove staff login for "${name}"?`)) {
      db.deleteUser(id);
      setUsers(db.getUsers());
      setNotification(`User "${name}" deactivated.`);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-stone-200 shadow-sm">
        <div className="flex items-center space-x-3.5">
          <div className="w-12 h-12 rounded-xl bg-stone-900 text-amber-400 flex items-center justify-center font-bold text-xl shadow-md">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-stone-900 font-sans">Enterprise Administration</h1>
            <p className="text-xs text-stone-500 mt-0.5">
              Manage physical tyre showrooms, assign staff roles, and configure system security
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => handleOpenOutletModal()}
            className="px-3.5 py-2 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-colors border border-stone-300"
          >
            <Plus className="w-4 h-4 text-stone-600" />
            <span>Add Tyre Hub</span>
          </button>
          <button
            onClick={() => handleOpenUserModal()}
            className="px-3.5 py-2 bg-stone-900 hover:bg-stone-800 text-amber-400 rounded-xl text-xs font-bold flex items-center space-x-1.5 shadow-md transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create User Login</span>
          </button>
        </div>
      </div>

      {notification && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-semibold flex items-center justify-between animate-in fade-in">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>{notification}</span>
          </div>
          <button onClick={() => setNotification('')} className="text-emerald-700 underline text-xs">
            Dismiss
          </button>
        </div>
      )}

      {/* Showrooms Directory */}
      <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-stone-200">
          <div>
            <h2 className="text-base font-bold text-stone-900">Showrooms & Fitting Hubs Directory</h2>
            <p className="text-xs text-stone-500">Retail fitting centers and regional truck tyre depots</p>
          </div>
          <span className="text-xs font-bold px-2 py-0.5 bg-stone-100 text-stone-600 rounded">
            {outlets.length} active locations
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {outlets.map((out) => (
            <div key={out.id} className="p-4 bg-stone-50 rounded-2xl border border-stone-200 space-y-3 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 bg-white border border-stone-200 text-stone-700 rounded">
                    {out.code}
                  </span>
                  <div className="flex items-center space-x-1">
                    <button onClick={() => handleOpenOutletModal(out)} className="p-1 text-stone-400 hover:text-stone-700 rounded">
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => handleDeleteOutlet(out.id, out.name)} className="p-1 text-stone-400 hover:text-red-600 rounded">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <h3 className="font-bold text-stone-900 text-sm mt-2">{out.name}</h3>
                <div className="space-y-1 mt-2 text-xs text-stone-500">
                  <div className="flex items-start space-x-1.5">
                    <MapPin className="w-3.5 h-3.5 text-stone-400 flex-shrink-0 mt-0.5" />
                    <span>{out.address}</span>
                  </div>
                  <div className="flex items-center space-x-1.5">
                    <Phone className="w-3.5 h-3.5 text-stone-400 flex-shrink-0" />
                    <span>{out.phone}</span>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-stone-200/80 flex items-center justify-between text-xs text-stone-600">
                <span>Manager: <strong className="text-stone-800">{out.manager || 'Assigned Lead'}</strong></span>
                <span className="font-mono text-[10px] text-stone-400">GST: {out.gstin}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Users Directory */}
      <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-stone-200">
          <div>
            <h2 className="text-base font-bold text-stone-900">User Access & Staff Directory</h2>
            <p className="text-xs text-stone-500">Authorized staff logins and role-based permissions</p>
          </div>
          <span className="text-xs font-bold px-2 py-0.5 bg-stone-100 text-stone-600 rounded">
            {users.length} registered accounts
          </span>
        </div>

        <div className="overflow-x-auto border border-stone-200 rounded-xl">
          <table className="w-full text-xs text-left">
            <thead className="bg-stone-100 text-stone-600 font-semibold border-b border-stone-200">
              <tr>
                <th className="py-3 px-3.5">User</th>
                <th className="py-3 px-3.5">Email / Login</th>
                <th className="py-3 px-3.5">Role Permission</th>
                <th className="py-3 px-3.5">Assigned Showroom</th>
                <th className="py-3 px-3.5 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {users.map((u) => {
                const assignedOut = u.outletIds?.length > 0 ? db.getOutlet(u.outletIds[0]) : null;
                return (
                  <tr key={u.id} className="hover:bg-stone-50">
                    <td className="py-3 px-3.5">
                      <div className="flex items-center space-x-2.5">
                        <div className="w-7 h-7 rounded-full bg-stone-900 text-amber-400 flex items-center justify-center font-bold text-[10px]">
                          {u.avatar || 'KT'}
                        </div>
                        <div className="font-bold text-stone-900">{u.name}</div>
                      </div>
                    </td>
                    <td className="py-3 px-3.5 font-mono text-stone-600">{u.email}</td>
                    <td className="py-3 px-3.5">
                      <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                        u.role === 'admin' ? 'bg-purple-100 text-purple-800' :
                        u.role === 'ca' ? 'bg-emerald-100 text-emerald-800' :
                        u.role === 'inventory_manager' ? 'bg-blue-100 text-blue-800' :
                        'bg-amber-100 text-amber-900'
                      }`}>
                        {u.roleBadge || u.role}
                      </span>
                    </td>
                    <td className="py-3 px-3.5 text-stone-600">
                      {assignedOut ? assignedOut.name : 'All Hubs (Enterprise)'}
                    </td>
                    <td className="py-3 px-3.5 text-center">
                      <div className="flex items-center justify-center space-x-1">
                        <button onClick={() => handleOpenUserModal(u)} className="p-1 text-stone-400 hover:text-stone-700 rounded">
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        {u.id !== currentUser.id && (
                          <button onClick={() => handleDeleteUser(u.id, u.name)} className="p-1 text-stone-400 hover:text-red-600 rounded">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Outlet */}
      {showOutletModal && (
        <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-stone-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 bg-stone-900 text-white border-b border-stone-800 flex items-center justify-between">
              <h3 className="font-bold">{editingOutlet ? 'Edit Tyre Hub' : 'Add New Tyre Hub'}</h3>
              <button onClick={() => setShowOutletModal(false)} className="text-stone-400 hover:text-white">✕</button>
            </div>
            <form onSubmit={handleSaveOutlet} className="p-6 space-y-3.5 text-xs">
              <div>
                <label className="block text-[11px] font-bold text-stone-600 uppercase mb-1">Showroom / Hub Name</label>
                <input
                  type="text"
                  value={outletName}
                  onChange={(e) => setOutletName(e.target.value)}
                  placeholder="e.g. Tezpur Highway Tyre Hub"
                  className="w-full p-2 bg-stone-50 border border-stone-300 rounded-xl"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-stone-600 uppercase mb-1">City / Region</label>
                  <input
                    type="text"
                    value={outletCity}
                    onChange={(e) => setOutletCity(e.target.value)}
                    placeholder="e.g. Tezpur"
                    className="w-full p-2 bg-stone-50 border border-stone-300 rounded-xl"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-stone-600 uppercase mb-1">Phone</label>
                  <input
                    type="tel"
                    value={outletPhone}
                    onChange={(e) => setOutletPhone(e.target.value)}
                    placeholder="+91 94350..."
                    className="w-full p-2 bg-stone-50 border border-stone-300 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-stone-600 uppercase mb-1">Address</label>
                <input
                  type="text"
                  value={outletAddress}
                  onChange={(e) => setOutletAddress(e.target.value)}
                  placeholder="Street / Road, Assam"
                  className="w-full p-2 bg-stone-50 border border-stone-300 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-stone-600 uppercase mb-1">GSTIN</label>
                  <input
                    type="text"
                    value={outletGstin}
                    onChange={(e) => setOutletGstin(e.target.value)}
                    className="w-full p-2 bg-stone-50 border border-stone-300 rounded-xl font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-stone-600 uppercase mb-1">Manager</label>
                  <input
                    type="text"
                    value={outletManager}
                    onChange={(e) => setOutletManager(e.target.value)}
                    className="w-full p-2 bg-stone-50 border border-stone-300 rounded-xl"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-stone-200 flex justify-end space-x-2">
                <button type="button" onClick={() => setShowOutletModal(false)} className="px-4 py-2 bg-stone-100 text-stone-700 rounded-xl font-bold">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-amber-500 text-stone-950 rounded-xl font-bold">Save Hub</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: User */}
      {showUserModal && (
        <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-stone-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 bg-stone-900 text-white border-b border-stone-800 flex items-center justify-between">
              <h3 className="font-bold">{editingUser ? 'Edit User Login' : 'Create Staff Login'}</h3>
              <button onClick={() => setShowUserModal(false)} className="text-stone-400 hover:text-white">✕</button>
            </div>
            <form onSubmit={handleSaveUser} className="p-6 space-y-3.5 text-xs">
              <div>
                <label className="block text-[11px] font-bold text-stone-600 uppercase mb-1">Staff Full Name</label>
                <input
                  type="text"
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  placeholder="e.g. Nilutpal Kalita"
                  className="w-full p-2 bg-stone-50 border border-stone-300 rounded-xl"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-stone-600 uppercase mb-1">Email / Login</label>
                  <input
                    type="email"
                    value={userEmail}
                    onChange={(e) => setUserEmail(e.target.value)}
                    placeholder="staff@kamrup.com"
                    className="w-full p-2 bg-stone-50 border border-stone-300 rounded-xl"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-stone-600 uppercase mb-1">Password</label>
                  <input
                    type="password"
                    value={userPassword}
                    onChange={(e) => setUserPassword(e.target.value)}
                    className="w-full p-2 bg-stone-50 border border-stone-300 rounded-xl"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-stone-600 uppercase mb-1">Role Permission</label>
                <select
                  value={userRole}
                  onChange={(e) => setUserRole(e.target.value)}
                  className="w-full p-2 bg-stone-50 border border-stone-300 rounded-xl font-bold"
                >
                  <option value="outlet_manager">Tyre Showroom Staff (Fast tyre billing & showroom stock)</option>
                  <option value="inventory_manager">Central Tyre Controller (Multi-hub stock matrix & transfers)</option>
                  <option value="ca">Chartered Accountant (CA) (Consolidated audit & tax export)</option>
                  <option value="admin">Administrator (Full system control)</option>
                </select>
              </div>

              {userRole === 'outlet_manager' && (
                <div>
                  <label className="block text-[11px] font-bold text-stone-600 uppercase mb-1">Assigned Tyre Showroom</label>
                  <select
                    value={userOutletId}
                    onChange={(e) => setUserOutletId(e.target.value)}
                    className="w-full p-2 bg-stone-50 border border-stone-300 rounded-xl font-bold"
                  >
                    {outlets.map(o => (
                      <option key={o.id} value={o.id}>{o.name} ({o.city})</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="pt-3 border-t border-stone-200 flex justify-end space-x-2">
                <button type="button" onClick={() => setShowUserModal(false)} className="px-4 py-2 bg-stone-100 text-stone-700 rounded-xl font-bold">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-amber-500 text-stone-950 rounded-xl font-bold">Save Staff User</button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
