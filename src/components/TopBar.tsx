import { useState, useMemo, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Bell, Menu, AlertTriangle, FileText, Phone, X, User, Settings, LogOut } from 'lucide-react';
import { machines } from '@/lib/mockData';
import { logout, getUser } from '@/lib/auth';

interface TopBarProps {
  title: string;
  onMenuClick?: () => void;
}

interface NotificationItem {
  id: string;
  type: 'urgent' | 'quote' | 'callback';
  title: string;
  message: string;
}

export default function TopBar({ title, onMenuClick }: TopBarProps) {
  const navigate = useNavigate();
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [avatarOpen, setAvatarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const notifRef = useRef<HTMLDivElement>(null);
  const avatarRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchOverlayRef = useRef<HTMLDivElement>(null);
  const user = getUser();

  const notifications = useMemo<NotificationItem[]>(() => {
    const items: NotificationItem[] = [];
    const now = new Date();

    machines.forEach(m => {
      if (m.status === 'urgent') {
        items.push({
          id: `urgent-${m.id}`,
          type: 'urgent',
          title: 'Machine urgente',
          message: `${m.clientName} — ${m.brand} ${m.model}`,
        });
      }
      if (m.quote && m.quote > 0 && !m.quoteApproved) {
        items.push({
          id: `quote-${m.id}`,
          type: 'quote',
          title: 'Devis en attente',
          message: `${m.clientName} — ${m.quote} TND`,
        });
      }
      if (m.quote && m.quote > 0 && !m.quoteApproved) {
        const diff = now.getTime() - m.dateReceived.getTime();
        if (diff > 72 * 3600 * 1000) {
          items.push({
            id: `callback-${m.id}`,
            type: 'callback',
            title: 'Rappel client',
            message: `${m.clientName} — pas de reponse depuis 72h`,
          });
        }
      }
    });

    return items;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [machines]);

  const notificationCount = notifications.length;

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
      if (avatarRef.current && !avatarRef.current.contains(e.target as Node)) setAvatarOpen(false);
    }
    if (notifOpen || avatarOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [notifOpen, avatarOpen]);

  useEffect(() => {
    if (searchOpen && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [searchOpen]);

  /* Focus trap for search overlay */
  useEffect(() => {
    if (!searchOpen) return;
    const overlay = searchOverlayRef.current;
    if (!overlay) return;

    const focusable = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;
      const elements = Array.from(overlay.querySelectorAll<HTMLElement>(focusable)).filter(el => !el.hasAttribute('disabled'));
      if (elements.length === 0) return;
      const first = elements[0];
      const last = elements[elements.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [searchOpen]);

  const iconMap = {
    urgent: <AlertTriangle className="w-4 h-4 text-[#ef4444]" />,
    quote: <FileText className="w-4 h-4 text-[#f97316]" />,
    callback: <Phone className="w-4 h-4 text-[#3b82f6]" />,
  };

  const bgMap = {
    urgent: 'bg-[#FEE2E2] dark:bg-red-900/20',
    quote: 'bg-[#FFEDD5] dark:bg-orange-900/20',
    callback: 'bg-[#DBEAFE] dark:bg-blue-900/20',
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && searchQuery.trim()) {
      setSearchOpen(false);
      navigate(`/machines?q=${encodeURIComponent(searchQuery)}`);
    }
    if (e.key === 'Escape') {
      setSearchOpen(false);
    }
  };

  return (
    <>
      <header className="h-14 bg-white dark:bg-dark-card border-b border-border-light dark:border-dark-border flex items-center justify-between px-4 lg:px-6 flex-shrink-0 z-30">
        <div className="flex items-center gap-3">
          <button
            onClick={onMenuClick}
            className="sm:hidden p-2 -ml-2 rounded-button hover:bg-brand-gray dark:hover:bg-dark-border transition-colors"
            aria-label="Menu"
          >
            <Menu className="w-5 h-5 text-text-primary dark:text-dark-text" />
          </button>
          <h1 className="text-h3 text-text-primary dark:text-dark-text">{title}</h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSearchOpen(true)}
            className="w-9 h-9 flex items-center justify-center rounded-button hover:bg-brand-gray dark:hover:bg-dark-border transition-colors"
            aria-label="Search"
          >
            <Search className="w-5 h-5 text-text-secondary dark:text-dark-muted" />
          </button>
          <div className="relative" ref={notifRef}>
            <button
              onClick={() => setNotifOpen(prev => !prev)}
              className="relative w-9 h-9 flex items-center justify-center rounded-button hover:bg-brand-gray dark:hover:bg-dark-border transition-colors"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5 text-text-secondary dark:text-dark-muted" />
              {notificationCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-[#ef4444] text-white text-micro rounded-full flex items-center justify-center font-medium">
                  {notificationCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-dark-card rounded-card border border-border-light dark:border-dark-border shadow-lg z-50 overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 border-b border-border-light dark:border-dark-border">
                  <span className="text-sm font-medium text-text-primary dark:text-dark-text">Notifications</span>
                  <button
                    onClick={() => setNotifOpen(false)}
                    className="p-1 rounded hover:bg-brand-gray dark:hover:bg-dark-border text-text-muted transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="max-h-72 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="px-4 py-6 text-center text-sm text-text-muted dark:text-dark-muted">
                      Aucune notification
                    </div>
                  ) : (
                    notifications.map(n => (
                      <div
                        key={n.id}
                        className="flex items-start gap-3 px-4 py-3 hover:bg-[#FAFAFA] dark:hover:bg-dark-border/50 transition-colors border-b border-border-light dark:border-dark-border last:border-0"
                      >
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${bgMap[n.type]}`}>
                          {iconMap[n.type]}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-text-primary dark:text-dark-text">{n.title}</p>
                          <p className="text-xs text-text-muted dark:text-dark-muted truncate">{n.message}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
          <div className="relative" ref={avatarRef}>
            <button
              onClick={() => setAvatarOpen(prev => !prev)}
              className="ml-1 w-8 h-8 rounded-full bg-brand-teal flex items-center justify-center text-white text-xs font-semibold hover:brightness-95 transition-all"
            >
              {user?.name?.charAt(0) || 'A'}
            </button>
            {avatarOpen && (
              <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-dark-card rounded-card border border-border-light dark:border-dark-border shadow-lg z-50 overflow-hidden">
                <div className="px-4 py-3 border-b border-border-light dark:border-dark-border">
                  <p className="text-sm font-medium text-text-primary dark:text-dark-text">{user?.name || 'Admin HakaTech'}</p>
                  <p className="text-xs text-text-muted dark:text-dark-muted">{user?.email || 'admin@hakatech.tn'}</p>
                </div>
                <div className="py-1">
                  <button onClick={() => { setAvatarOpen(false); navigate('/settings'); }} className="w-full flex items-center gap-2 px-4 py-2 text-sm text-text-secondary dark:text-dark-muted hover:bg-[#F9FAFB] dark:hover:bg-dark-border transition-colors">
                    <User className="w-4 h-4" /> Profile
                  </button>
                  <button onClick={() => { setAvatarOpen(false); navigate('/settings'); }} className="w-full flex items-center gap-2 px-4 py-2 text-sm text-text-secondary dark:text-dark-muted hover:bg-[#F9FAFB] dark:hover:bg-dark-border transition-colors">
                    <Settings className="w-4 h-4" /> Settings
                  </button>
                </div>
                <div className="border-t border-border-light dark:border-dark-border py-1">
                  <button onClick={() => { setAvatarOpen(false); logout(); navigate('/login'); }} className="w-full flex items-center gap-2 px-4 py-2 text-sm text-[#ef4444] hover:bg-[#FEE2E2] dark:hover:bg-red-900/20 transition-colors">
                    <LogOut className="w-4 h-4" /> Logout
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Search Overlay */}
      {searchOpen && (
        <div ref={searchOverlayRef} className="fixed inset-0 z-[100] bg-black/40 backdrop-blur-sm flex items-start justify-center pt-24 sm:pt-32" onClick={() => setSearchOpen(false)}>
          <div className="w-full max-w-lg mx-4 bg-white dark:bg-dark-card rounded-card border border-border-light dark:border-dark-border shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="flex items-center gap-3 px-4 py-3 border-b border-border-light dark:border-dark-border">
              <Search className="w-5 h-5 text-text-muted" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder="Search machines, clients, codes..."
                className="flex-1 bg-transparent text-sm text-text-primary dark:text-dark-text placeholder:text-text-muted outline-none"
              />
              <button onClick={() => setSearchOpen(false)} className="p-1 rounded hover:bg-brand-gray dark:hover:bg-dark-border text-text-muted transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="px-4 py-3 text-xs text-text-muted">
              Press <kbd className="px-1.5 py-0.5 bg-[#F5F5F5] dark:bg-dark-border rounded text-[10px] font-mono">Enter</kbd> to search machines
            </div>
          </div>
        </div>
      )}
    </>
  );
}
