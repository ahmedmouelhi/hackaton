import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Cpu,
  Users,
  BarChart3,
  MessageCircle,
  Phone,
  Bot,
  Settings,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const mobileTabs = [
  { to: '/', icon: LayoutDashboard, label: 'Home' },
  { to: '/machines', icon: Cpu, label: 'Machines' },
  { to: '/clients', icon: Users, label: 'Clients' },
  { to: '/statistics', icon: BarChart3, label: 'Stats' },
  { to: '/whatsapp', icon: MessageCircle, label: 'WhatsApp' },
  { to: '/ivr', icon: Phone, label: 'IVR' },
  { to: '/agents', icon: Bot, label: 'Agents' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

export default function MobileNav() {
  return (
    <nav className="sm:hidden fixed bottom-0 left-0 right-0 h-14 bg-white dark:bg-dark-card border-t border-border-light dark:border-dark-border z-50 flex items-center justify-around pb-safe">
      {mobileTabs.map(tab => {
        const Icon = tab.icon;
        return (
          <NavLink
            key={tab.to}
            to={tab.to}
            className={({ isActive }) =>
              cn(
                'flex flex-col items-center justify-center gap-0.5 w-14 h-14 text-micro font-medium transition-colors',
                isActive ? 'text-brand-teal' : 'text-text-muted dark:text-dark-muted',
              )
            }
          >
            <Icon className="w-5 h-5" />
            <span>{tab.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}
