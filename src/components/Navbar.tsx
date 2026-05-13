import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Cpu,
  Users,
  MessageCircle,
  Phone,
  BarChart3,
  Bot,
  Settings,
  Moon,
  Sun,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { getUser } from '@/lib/auth';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/machines', icon: Cpu, label: 'Machines' },
  { to: '/clients', icon: Users, label: 'Clients' },
  { to: '/whatsapp', icon: MessageCircle, label: 'WhatsApp Sim' },
  { to: '/ivr', icon: Phone, label: 'IVR Sim' },
  { to: '/statistics', icon: BarChart3, label: 'Statistics' },
  { to: '/agents', icon: Bot, label: 'AI Agents' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

interface NavbarProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
}

export default function Navbar({ darkMode, onToggleDarkMode }: NavbarProps) {
  const location = useLocation();
  const user = getUser();

  return (
    <nav className="hidden lg:flex flex-col w-[240px] bg-white dark:bg-dark-card border-r border-border-light dark:border-dark-border h-screen sticky top-0 z-40 flex-shrink-0">
      {/* Logo area */}
      <div className="h-16 flex items-center px-4 border-b border-border-light dark:border-dark-border">
        <img src="/logo-hakatech.svg" alt="HakaTech" className="h-8" />
      </div>

      {/* Nav items */}
      <div className="flex-1 py-4 px-3 space-y-1 overflow-y-auto scrollbar-thin">
        {navItems.map(item => {
          const isActive =
            item.to === '/'
              ? location.pathname === '/' || location.pathname === ''
              : location.pathname.startsWith(item.to);
          const Icon = item.icon;

          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={cn(
                'flex items-center gap-3 h-11 px-3 rounded-button text-sm font-medium transition-colors',
                isActive
                  ? 'bg-teal-light dark:bg-teal-light/10 text-brand-teal border-l-[3px] border-brand-teal'
                  : 'text-text-secondary dark:text-dark-muted hover:bg-[#F9FAFB] dark:hover:bg-dark-border border-l-[3px] border-transparent',
              )}
            >
              <Icon className="w-5 h-5 flex-shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </div>

      {/* Bottom section */}
      <div className="p-3 border-t border-border-light dark:border-dark-border space-y-2">
        <button
          onClick={onToggleDarkMode}
          className="w-full flex items-center gap-3 h-10 px-3 rounded-button text-sm font-medium text-text-secondary dark:text-dark-muted hover:bg-[#F9FAFB] dark:hover:bg-dark-border transition-colors"
        >
          {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          <span>{darkMode ? 'Light Mode' : 'Dark Mode'}</span>
        </button>
        <div className="flex items-center gap-3 px-3 py-2">
          <div className="w-8 h-8 rounded-full bg-brand-teal flex items-center justify-center text-white text-xs font-semibold">
            {user?.name?.charAt(0) || 'A'}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium text-text-primary dark:text-dark-text truncate">
              {user?.name || 'Admin HakaTech'}
            </div>
            <div className="text-xs text-text-muted dark:text-dark-muted">{user?.role || 'Manager'}</div>
          </div>
        </div>
      </div>
    </nav>
  );
}
