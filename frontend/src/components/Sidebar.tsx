'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import {
  LayoutDashboard,
  FilePlus,
  History,
  CheckSquare,
  Users,
  Building,
  Calendar,
  LogOut,
  Sun,
  Moon,
  Bell,
  CheckCircle2,
  Lock
} from 'lucide-react';

export default function Sidebar() {
  const { user, logout, apiFetch } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const pathname = usePathname();
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);

  useEffect(() => {
    if (user) {
      fetchNotifications();
      const interval = setInterval(fetchNotifications, 30000); // Poll every 30s
      return () => clearInterval(interval);
    }
  }, [user]);

  const fetchNotifications = async () => {
    try {
      const res = await apiFetch('/notifications');
      if (res.ok) {
        const data = await res.json();
        setNotifications(data);
        setUnreadNotifications(data.filter((n: any) => !n.isRead).length);
      }
    } catch (err) {
      console.error('Failed to load notifications', err);
    }
  };

  const markAllAsRead = async () => {
    try {
      await apiFetch('/notifications/read-all', { method: 'POST' });
      setUnreadNotifications(0);
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    } catch (err) {
      console.error(err);
    }
  };

  if (!user) return null;

  const links = [];

  if (user.role === 'STUDENT') {
    links.push(
      { label: 'Dashboard', href: '/student/dashboard', icon: LayoutDashboard },
      { label: 'Apply for OD', href: '/student/apply', icon: FilePlus }
    );
  } else if (user.role === 'COORDINATOR') {
    links.push(
      { label: 'Coordinator Panel', href: '/coordinator/dashboard', icon: CheckSquare }
    );
  } else if (user.role === 'HOD') {
    links.push(
      { label: 'HOD Approvals', href: '/hod/dashboard', icon: CheckSquare }
    );
  } else if (user.role === 'ADMIN') {
    links.push(
      { label: 'Dashboard', href: '/admin/dashboard', icon: LayoutDashboard }
    );
  }

  return (
    <div className="w-64 bg-slate-900 text-slate-100 flex flex-col h-screen sticky top-0 border-r border-slate-800 shrink-0 z-30">
      {/* College Logo and Header */}
      <div className="p-5 border-b border-slate-800 flex items-center gap-3">
        <img
          src="/public/assets/college-logo.png"
          alt="College Logo"
          className="w-10 h-10 object-contain rounded-md bg-white p-1"
          onError={(e) => {
            // Text fallback
            e.currentTarget.style.display = 'none';
          }}
        />
        <div>
          <h2 className="font-bold text-sm tracking-wide text-brand-success">SmartOD</h2>
          <p className="text-xs text-slate-400">Easwari ERP Portal</p>
        </div>
      </div>

      {/* User Information */}
      <div className="p-4 bg-slate-950/40 border-b border-slate-800/80">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-brand-primary flex items-center justify-center font-bold text-sm text-white">
            {user.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
          </div>
          <div className="overflow-hidden">
            <h4 className="text-sm font-semibold truncate">{user.name}</h4>
            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block mt-0.5">
              {user.role} {user.department ? `(${user.department})` : ''}
            </span>
          </div>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {links.map((link) => {
          const Icon = link.icon;
          const isActive = pathname === link.href;
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
                isActive
                  ? 'bg-brand-primary text-white shadow-md shadow-brand-primary/20'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{link.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Notifications Drawer */}
      {showNotifications && (
        <div className="absolute left-64 bottom-20 w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl rounded-lg overflow-hidden text-slate-800 dark:text-slate-200 z-50">
          <div className="p-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex justify-between items-center">
            <span className="font-semibold text-xs">Notifications</span>
            {unreadNotifications > 0 && (
              <button onClick={markAllAsRead} className="text-[10px] text-brand-success font-bold hover:underline">
                Mark all read
              </button>
            )}
          </div>
          <div className="max-h-60 overflow-y-auto text-xs divide-y divide-slate-100 dark:divide-slate-800">
            {notifications.length === 0 ? (
              <div className="p-4 text-center text-slate-400">No notifications yet.</div>
            ) : (
              notifications.map((n) => (
                <div key={n.id} className={`p-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 ${!n.isRead ? 'bg-blue-50/20' : ''}`}>
                  <h5 className="font-semibold text-brand-success flex items-center gap-1.5">
                    {!n.isRead && <span className="w-1.5 h-1.5 bg-brand-success rounded-full"></span>}
                    {n.title}
                  </h5>
                  <p className="text-slate-500 dark:text-slate-400 mt-1">{n.message}</p>
                  <span className="text-[9px] text-slate-400 block mt-1">
                    {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Bottom Controls */}
      <div className="p-4 border-t border-slate-800 space-y-2">
        {/* Notifications & Theme Toggle */}
        <div className="flex gap-2 justify-between">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="flex-1 py-1.5 px-3 rounded-lg border border-slate-800 text-slate-400 hover:text-slate-100 hover:bg-slate-800 flex items-center justify-center gap-1.5 text-xs relative"
          >
            <Bell className="w-4 h-4" />
            <span>Alerts</span>
            {unreadNotifications > 0 && (
              <span className="absolute top-1 right-2 bg-brand-error text-white font-bold text-[9px] w-4 h-4 flex items-center justify-center rounded-full">
                {unreadNotifications}
              </span>
            )}
          </button>
          
          <button
            onClick={toggleTheme}
            className="py-1.5 px-3 rounded-lg border border-slate-800 text-slate-400 hover:text-slate-100 hover:bg-slate-800 flex items-center justify-center gap-1 text-xs"
          >
            {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>
        </div>

        {/* Logout */}
        <button
          onClick={logout}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-slate-800 hover:bg-brand-error hover:text-white rounded-lg text-slate-300 text-sm font-semibold transition-all"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );
}
