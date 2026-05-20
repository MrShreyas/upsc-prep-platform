'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { 
  LayoutDashboard, 
  FileText, 
  ClipboardList, 
  History, 
  BookOpen, 
  Menu, 
  X, 
  LogOut, 
  User, 
  UploadCloud 
} from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function Navigation({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, initialize, signOut, loading } = useAuthStore();
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    initialize();
  }, [initialize]);

  // Distraction-free exam mode checklist:
  // If user is currently taking an exam, hide all navigation bars entirely!
  const isExamMode = pathname?.includes('/run');

  if (loading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-slate-950 text-slate-100">
        <div className="flex flex-col items-center gap-3">
          <BookOpen className="h-10 w-10 animate-bounce text-indigo-500" />
          <p className="text-sm font-medium tracking-wide">Initializing UPSC platform...</p>
        </div>
      </div>
    );
  }

  // If exam mode, just render page contents
  if (isExamMode) {
    return <main className="flex-1 min-h-screen bg-slate-950 text-slate-100">{children}</main>;
  }

  const isAdmin = user?.role === 'admin';
  const isLoggedIn = !!user;

  // Sign out handle
  const handleLogout = async () => {
    await signOut();
    router.push('/login');
  };

  const navItems = isAdmin
    ? [
        { name: 'Admin Hub', href: '/admin/dashboard', icon: LayoutDashboard },
        { name: 'Manage PDFs', href: '/admin/pdfs', icon: UploadCloud },
        { name: 'Review Queue', href: '/admin/review', icon: ClipboardList },
      ]
    : [
        { name: 'User Dashboard', href: '/dashboard', icon: LayoutDashboard },
        { name: 'Practice Tests', href: '/tests', icon: BookOpen },
      ];

  return (
    <div className="flex min-h-screen bg-slate-950 text-slate-100 font-sans">
      {/* DESKTOP SIDEBAR */}
      {isLoggedIn && (
        <aside
          className={`hidden md:flex flex-col bg-slate-900 border-r border-slate-800 transition-all duration-300 ${
            sidebarOpen ? 'w-64' : 'w-20'
          }`}
        >
          {/* Logo Section */}
          <div className="h-16 flex items-center justify-between px-4 border-b border-slate-800">
            {sidebarOpen ? (
              <span className="text-lg font-bold bg-gradient-to-r from-indigo-400 to-cyan-400 bg-clip-text text-transparent">
                UPSC PrepEngine
              </span>
            ) : (
              <BookOpen className="h-6 w-6 text-indigo-400 mx-auto" />
            )}
            <Button
              variant="ghost"
              size="icon"
              className="text-slate-400 hover:text-white"
              onClick={() => setSidebarOpen(!sidebarOpen)}
            >
              {sidebarOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </Button>
          </div>

          {/* Nav Items */}
          <nav className="flex-1 py-6 px-3 space-y-1">
            {navItems.map((item) => {
              const active = pathname === item.href || pathname?.startsWith(item.href + '/');
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                    active
                      ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                      : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <Icon className="h-5 w-5 shrink-0" />
                  {sidebarOpen && <span>{item.name}</span>}
                </Link>
              );
            })}
          </nav>

          {/* Footer User Info */}
          <div className="p-4 border-t border-slate-800 flex flex-col gap-2">
            {sidebarOpen && (
              <div className="flex items-center gap-3 mb-2">
                <div className="h-8 w-8 rounded-full bg-indigo-500/20 flex items-center justify-center">
                  <User className="h-4 w-4 text-indigo-400" />
                </div>
                <div className="overflow-hidden">
                  <p className="text-xs font-semibold truncate">{user?.full_name}</p>
                  <span className="text-[10px] text-slate-500 uppercase tracking-wider">{user?.role}</span>
                </div>
              </div>
            )}
            <Button
              onClick={handleLogout}
              variant="destructive"
              size={sidebarOpen ? 'default' : 'icon'}
              className="w-full flex items-center justify-center gap-2"
            >
              <LogOut className="h-4 w-4" />
              {sidebarOpen && <span>Log Out</span>}
            </Button>
          </div>
        </aside>
      )}

      {/* MOBILE SHELL CONTAINER */}
      <div className="flex-1 flex flex-col overflow-x-hidden min-h-screen">
        {/* MOBILE TOP BAR */}
        <header className="h-16 md:hidden flex items-center justify-between px-4 bg-slate-900 border-b border-slate-800 shrink-0">
          <span className="text-md font-bold bg-gradient-to-r from-indigo-400 to-cyan-400 bg-clip-text text-transparent">
            UPSC PrepEngine
          </span>
          {isLoggedIn && (
            <Button
              variant="ghost"
              size="icon"
              className="text-slate-400 hover:text-white"
              onClick={handleLogout}
            >
              <LogOut className="h-5 w-5" />
            </Button>
          )}
        </header>

        {/* PAGE CONTENTS */}
        <main className="flex-1 p-4 md:p-8 pb-24 md:pb-8 max-w-7xl w-full mx-auto">
          {children}
        </main>

        {/* MOBILE BOTTOM NAVIGATION BAR */}
        {isLoggedIn && (
          <nav className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-slate-900 border-t border-slate-800 flex items-center justify-around z-50">
            {navItems.map((item) => {
              const active = pathname === item.href || pathname?.startsWith(item.href + '/');
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex flex-col items-center justify-center w-16 h-full gap-1 transition-all ${
                    active ? 'text-indigo-400' : 'text-slate-500'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  <span className="text-[10px] font-medium">{item.name.split(' ')[0]}</span>
                </Link>
              );
            })}
          </nav>
        )}
      </div>
    </div>
  );
}
