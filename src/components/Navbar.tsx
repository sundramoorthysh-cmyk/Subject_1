import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import type { AppView, StudentProfile } from '../types';

interface NavbarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  student: StudentProfile | null;
  isAdmin: boolean;
  onSignOut: () => void;
}

export function Navbar({ activeView, onNavigate, student, isAdmin, onSignOut }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: { id: AppView; label: string }[] = [
    { id: 'home', label: 'Overview' },
    { id: 'dashboard', label: 'Portal' },
    { id: 'learn', label: 'Lectures' },
    { id: 'certificates', label: 'Certificates' },
    { id: 'verify', label: 'Verify' },
  ];

  if (isAdmin) {
    navItems.push({ id: 'admin', label: 'Admin' });
  }

  const handleNav = (id: AppView) => {
    setMobileOpen(false);
    onNavigate(id);
  };

  return (
    <header className="no-print sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="font-serif-display text-xl font-semibold tracking-tight text-navy-900 whitespace-nowrap shrink-0 cursor-pointer"
        >
          AGNI Academy
        </button>

        {/* Zone 2: Clean single-line typography nav links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
          {navItems.map((item) => {
            const active = activeView === item.id || (item.id === 'learn' && activeView === 'exam');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-navy-900 text-navy-900'
                    : 'border-transparent hover:text-navy-900 hover:border-slate-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="hidden md:flex items-center shrink-0">
          {student ? (
            <button
              type="button"
              onClick={onSignOut}
              className="px-4 py-2 text-xs font-semibold text-navy-900 border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign out
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleNav('auth')}
              className="px-4 py-2 text-xs font-semibold text-white bg-navy-900 rounded-lg hover:bg-navy-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Student login
            </button>
          )}
        </div>

        <button
          type="button"
          aria-label="Toggle menu"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="md:hidden p-2 text-slate-700 hover:text-navy-900 cursor-pointer"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-6 py-4 space-y-2">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`block w-full text-left py-2 text-sm font-medium cursor-pointer ${
                activeView === item.id ? 'text-navy-900 font-semibold' : 'text-slate-600'
              }`}
            >
              {item.label}
            </button>
          ))}
          <div className="pt-2 border-t border-slate-100">
            {student ? (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onSignOut();
                }}
                className="w-full py-2.5 text-sm font-semibold text-navy-900 border border-slate-300 rounded-lg cursor-pointer"
              >
                Sign out ({student.name})
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleNav('auth')}
                className="w-full py-2.5 text-sm font-semibold text-white bg-navy-900 rounded-lg cursor-pointer"
              >
                Student login
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
