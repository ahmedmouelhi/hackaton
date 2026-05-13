import { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { format, formatDistanceToNow } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, Plus, X, Eye, Pencil, MoreHorizontal, ChevronDown, ChevronUp,
  Filter, LayoutList, LayoutGrid, Phone, Mail, Trash2, CheckCircle2,
  XCircle, Clock, ArrowUpDown, Send, StickyNote, Cpu, Laptop, HardDrive,
  Printer as PrinterIcon, Gamepad2, BatteryCharging, Wifi, ChevronRight,
  Wrench, AlertCircle, Package, ClipboardCheck, Truck, MessageSquare,
  User, Calendar, Hash, FileText, DollarSign, Save, PenLine, ChevronLeft,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import StatusBadge from '@/components/StatusBadge';
import { getMachines, searchMachines, updateMachineStatus, getTechnicians, addMachine, updateMachine, deleteMachine } from '@/lib/mockApi';
import type { Machine, Status, Note } from '@/types';

/* ------------------------------------------------------------------ */
/*  Constants                                                          */
/* ------------------------------------------------------------------ */

const STATUS_ORDER: Status[] = ['received', 'in_diagnosis', 'waiting_parts', 'in_repair', 'ready', 'delivered'];

const STATUS_LABELS: Record<string, string> = {
  received: 'Received',
  in_diagnosis: 'In Diagnosis',
  waiting_parts: 'Waiting Parts',
  in_repair: 'In Repair',
  ready: 'Ready',
  delivered: 'Delivered',
  urgent: 'Urgent',
};

const DEVICE_TYPES = ['laptop', 'desktop', 'printer', 'console', 'ups', 'network'] as const;

const DEVICE_LABELS: Record<string, string> = {
  laptop: 'Laptop', desktop: 'Desktop', printer: 'Printer',
  console: 'Console', ups: 'UPS', network: 'Network',
};

const DEVICE_ICONS: Record<string, typeof Laptop> = {
  laptop: Laptop, desktop: HardDrive, printer: PrinterIcon,
  console: Gamepad2, ups: BatteryCharging, network: Wifi,
};

const ITEMS_PER_PAGE = 10;

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

function getInitials(name: string) {
  return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
}

function avatarColor(name: string) {
  const colors = ['#48babb', '#3b82f6', '#a855f7', '#f97316', '#22c55e', '#ef4444', '#8b5cf6', '#14b8a6'];
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return colors[Math.abs(hash) % colors.length];
}

function formatDate(d: Date) {
  try { return formatDistanceToNow(d, { addSuffix: true }); } catch { return ''; }
}

function formatDateFull(d: Date) {
  try { return format(d, 'MMM d, yyyy h:mm a'); } catch { return ''; }
}

function generateTrackingCode(count: number) {
  const next = count + 1;
  return `HT-${String(next).padStart(5, '0')}`;
}

const statusToTimeline = (status: Status) => {
  const map: Record<string, { label: string; icon: typeof Clock; color: string }> = {
    received: { label: 'Received', icon: Package, color: '#3b82f6' },
    in_diagnosis: { label: 'In Diagnosis', icon: Search, color: '#a855f7' },
    waiting_parts: { label: 'Waiting Parts', icon: Clock, color: '#f97316' },
    in_repair: { label: 'In Repair', icon: Wrench, color: '#f97316' },
    ready: { label: 'Ready', icon: ClipboardCheck, color: '#22c55e' },
    delivered: { label: 'Delivered', icon: Truck, color: '#22c55e' },
    urgent: { label: 'Urgent', icon: AlertCircle, color: '#ef4444' },
  };
  return map[status] || map.received;
};

/* ------------------------------------------------------------------ */
/*  Toast helpers                                                      */
/* ------------------------------------------------------------------ */
function showSuccess(msg: string) { toast.success(msg); }
function showError(msg: string) { toast.error(msg); }

/* ================================================================== */
/*  SKELETONS                                                          */
/* ================================================================== */

function TableSkeleton() {
  return (
    <div className="bg-white dark:bg-dark-card rounded-card border border-border-light dark:border-dark-border overflow-hidden">
      <div className="grid grid-cols-8 gap-4 p-4 bg-[#F9FAFB] dark:bg-dark-border border-b border-border-light dark:border-dark-border">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-4 skeleton-shimmer rounded" />
        ))}
      </div>
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="grid grid-cols-8 gap-4 p-4 border-b border-[#F3F4F6] dark:border-dark-border">
          {Array.from({ length: 8 }).map((_, j) => (
            <div key={j} className="h-4 skeleton-shimmer rounded" style={{ animationDelay: `${i * 0.1 + j * 0.05}s` }} />
          ))}
        </div>
      ))}
    </div>
  );
}

function CardSkeleton() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="bg-white dark:bg-dark-card rounded-card border border-border-light dark:border-dark-border p-4 space-y-3">
          <div className="flex justify-between">
            <div className="h-4 w-24 skeleton-shimmer rounded" />
            <div className="h-6 w-20 skeleton-shimmer rounded" />
          </div>
          <div className="h-4 w-32 skeleton-shimmer rounded" />
          <div className="h-4 w-40 skeleton-shimmer rounded" />
          <div className="flex justify-between">
            <div className="h-4 w-20 skeleton-shimmer rounded" />
            <div className="h-4 w-16 skeleton-shimmer rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ================================================================== */
/*  EMPTY STATE                                                        */
/* ================================================================== */

function EmptyState({ onClear }: { onClear: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center py-16 text-center"
    >
      <img src="/empty-state-machines.svg" alt="No machines" className="w-48 h-48 mb-4 opacity-60" />
      <h3 className="text-h3 text-text-primary dark:text-dark-text mb-2">No machines found</h3>
      <p className="text-body text-text-secondary dark:text-dark-muted mb-4">Try adjusting your filters or search query</p>
      <button onClick={onClear} className="px-4 py-2 bg-brand-teal text-white rounded-button text-sm font-medium hover:opacity-90 transition-opacity">
        Clear filters
      </button>
    </motion.div>
  );
}

/* ================================================================== */
/*  MAIN COMPONENT                                                     */
/* ================================================================== */

export default function Machines() {
  const [searchParams, setSearchParams] = useSearchParams();

  /* State */
  const [machines, setMachines] = useState<Machine[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'table' | 'card'>(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 640) return 'card';
    return 'table';
  });
  const [page, setPage] = useState(1);
  const [selectedMachine, setSelectedMachine] = useState<Machine | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingMachine, setEditingMachine] = useState<Machine | null>(null);
  const [sortField, setSortField] = useState<string>('dateReceived');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [techniciansList, setTechniciansList] = useState<string[]>([]);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [quoteModalMachine, setQuoteModalMachine] = useState<Machine | null>(null);
  const [quoteAmount, setQuoteAmount] = useState('');

  /* Filter state */
  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [statusFilters, setStatusFilters] = useState<string[]>(() => {
    const s = searchParams.get('status');
    return s ? s.split(',') : [];
  });
  const [deviceFilters, setDeviceFilters] = useState<string[]>(() => {
    const d = searchParams.get('device');
    return d ? d.split(',') : [];
  });
  const [techFilter, setTechFilter] = useState(searchParams.get('tech') || '');

  /* Fetch data */
  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const [m, t] = await Promise.all([getMachines(), getTechnicians()]);
        if (!cancelled) {
          setMachines(m);
          setTechniciansList(t.map(x => x.name));
        }
      } catch {
        if (!cancelled) showError('Failed to load machines');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, []);

  /* Responsive view mode */
  useEffect(() => {
    const handler = () => {
      if (window.innerWidth < 640) setViewMode('card');
    };
    window.addEventListener('resize', handler);
    handler();
    return () => window.removeEventListener('resize', handler);
  }, []);

  /* Debounced search API */
  useEffect(() => {
    const timer = setTimeout(async () => {
      if (search) {
        setLoading(true);
        try {
          const results = await searchMachines(search);
          setMachines(results);
        } catch {
          showError('Search failed');
        } finally {
          setLoading(false);
        }
      } else {
        const m = await getMachines();
        setMachines(m);
        setLoading(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  /* Sync URL params */
  useEffect(() => {
    const params = new URLSearchParams();
    if (search) params.set('q', search);
    if (statusFilters.length) params.set('status', statusFilters.join(','));
    if (deviceFilters.length) params.set('device', deviceFilters.join(','));
    if (techFilter) params.set('tech', techFilter);
    setSearchParams(params, { replace: true });
  }, [search, statusFilters, deviceFilters, techFilter]);

  /* Reset page on filter change */
  useEffect(() => { setPage(1); }, [search, statusFilters, deviceFilters, techFilter]);

  /* Filtered & sorted */
  const filtered = useMemo(() => {
    let data = [...machines];
    if (statusFilters.length) data = data.filter(m => statusFilters.includes(m.status));
    if (deviceFilters.length) data = data.filter(m => deviceFilters.includes(m.deviceType));
    if (techFilter) data = data.filter(m => m.technician === techFilter);
    data.sort((a, b) => {
      let av: unknown = a[sortField as keyof Machine];
      let bv: unknown = b[sortField as keyof Machine];
      if (av instanceof Date && bv instanceof Date) {
        return sortDir === 'asc' ? av.getTime() - bv.getTime() : bv.getTime() - av.getTime();
      }
      if (typeof av === 'string' && typeof bv === 'string') {
        return sortDir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av);
      }
      return 0;
    });
    return data;
  }, [machines, statusFilters, deviceFilters, techFilter, sortField, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const paginated = filtered.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  const hasFilters = search || statusFilters.length || deviceFilters.length || techFilter;

  /* Handlers */
  const toggleStatus = (s: string) => {
    setStatusFilters(prev => prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s]);
  };
  const toggleDevice = (d: string) => {
    setDeviceFilters(prev => prev.includes(d) ? prev.filter(x => x !== d) : [...prev, d]);
  };
  const clearFilters = () => {
    setSearch(''); setStatusFilters([]); setDeviceFilters([]); setTechFilter('');
  };
  const toggleSort = (field: string) => {
    if (sortField === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortDir('asc'); }
  };

  const openDrawer = (m: Machine) => { setSelectedMachine(m); setDrawerOpen(true); };
  const openAddModal = () => { setEditingMachine(null); setModalOpen(true); };
  const openEditModal = (m: Machine) => { setEditingMachine(m); setModalOpen(true); };

  const handleStatusChange = async (machineId: string, newStatus: Status) => {
    try {
      setMachines(prev => prev.map(m => m.id === machineId ? { ...m, status: newStatus } : m));
      if (selectedMachine?.id === machineId) {
        setSelectedMachine(prev => prev ? { ...prev, status: newStatus } : null);
      }
      showSuccess(`Status updated to ${STATUS_LABELS[newStatus] || newStatus}`);
      await updateMachineStatus(machineId, newStatus);
    } catch {
      showError('Failed to update status');
      const refreshed = await getMachines();
      setMachines(refreshed);
    }
  };

  const handleDelete = (id: string) => {
    setDeleteConfirmId(id);
  };

  const confirmDelete = async () => {
    if (!deleteConfirmId) return;
    try {
      await deleteMachine(deleteConfirmId);
      setMachines(prev => prev.filter(m => m.id !== deleteConfirmId));
      setDrawerOpen(false);
      setSelectedMachine(null);
      setDeleteConfirmId(null);
      showSuccess('Machine deleted');
    } catch {
      showError('Failed to delete machine');
    }
  };

  const handleSaveMachine = async (machine: Machine) => {
    try {
      if (editingMachine) {
        await updateMachine(machine);
        setMachines(prev => prev.map(m => m.id === machine.id ? machine : m));
        showSuccess('Machine updated');
      } else {
        await addMachine(machine);
        setMachines(prev => [machine, ...prev]);
        showSuccess('Machine created');
      }
      setModalOpen(false);
    } catch {
      showError('Failed to save machine');
    }
  };

  /* ---------------------------------------------------------------- */
  /*  Render                                                             */
  /* ---------------------------------------------------------------- */
  return (
    <div className="space-y-4">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-h1 text-text-primary dark:text-dark-text">Machines</h1>
          <span className="px-3 py-1 bg-teal-light dark:bg-brand-teal/20 text-brand-teal rounded-pill text-xs font-semibold">
            {filtered.length}
          </span>
        </div>
        <button
          onClick={openAddModal}
          className="inline-flex items-center gap-2 h-11 px-5 bg-brand-teal text-white rounded-button text-sm font-medium hover:opacity-90 active:scale-[0.97] transition-all self-start"
        >
          <Plus className="w-4 h-4" /> New Machine
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white dark:bg-dark-card rounded-card border border-border-light dark:border-dark-border p-3 space-y-3">
        {/* Row 1: Search + view toggle */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 sm:max-w-[320px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by code, client, or phone..."
              className="w-full h-11 pl-10 pr-10 rounded-button border border-border-light dark:border-dark-border bg-transparent text-sm text-text-primary dark:text-dark-text placeholder:text-text-muted focus:border-brand-teal focus:ring-[3px] focus:ring-brand-teal/15 outline-none transition-all"
            />
            {search && (
              <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Desktop filters */}
          <div className="hidden sm:flex items-center gap-2 flex-wrap">
            {/* Status dropdown */}
            <div className="relative group">
              <button className="inline-flex items-center gap-1.5 h-11 px-3 border border-border-light dark:border-dark-border rounded-button text-sm text-text-secondary dark:text-dark-muted hover:border-brand-teal transition-colors">
                Status <ChevronDown className="w-3.5 h-3.5" />
              </button>
              <div className="absolute top-full left-0 mt-1 w-44 bg-white dark:bg-dark-card border border-border-light dark:border-dark-border rounded-card shadow-card-hover z-30 hidden group-hover:block p-2">
                {STATUS_ORDER.map(s => (
                  <label key={s} className="flex items-center gap-2 px-2 py-1.5 rounded cursor-pointer hover:bg-[#F9FAFB] dark:hover:bg-dark-border">
                    <input type="checkbox" checked={statusFilters.includes(s)} onChange={() => toggleStatus(s)} className="accent-brand-teal" />
                    <span className="text-sm text-text-primary dark:text-dark-text">{STATUS_LABELS[s]}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Device dropdown */}
            <div className="relative group">
              <button className="inline-flex items-center gap-1.5 h-11 px-3 border border-border-light dark:border-dark-border rounded-button text-sm text-text-secondary dark:text-dark-muted hover:border-brand-teal transition-colors">
                Device <ChevronDown className="w-3.5 h-3.5" />
              </button>
              <div className="absolute top-full left-0 mt-1 w-40 bg-white dark:bg-dark-card border border-border-light dark:border-dark-border rounded-card shadow-card-hover z-30 hidden group-hover:block p-2">
                {DEVICE_TYPES.map(d => (
                  <label key={d} className="flex items-center gap-2 px-2 py-1.5 rounded cursor-pointer hover:bg-[#F9FAFB] dark:hover:bg-dark-border">
                    <input type="checkbox" checked={deviceFilters.includes(d)} onChange={() => toggleDevice(d)} className="accent-brand-teal" />
                    <span className="text-sm text-text-primary dark:text-dark-text">{DEVICE_LABELS[d]}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Technician dropdown */}
            <div className="relative group">
              <button className="inline-flex items-center gap-1.5 h-11 px-3 border border-border-light dark:border-dark-border rounded-button text-sm text-text-secondary dark:text-dark-muted hover:border-brand-teal transition-colors">
                Technician <ChevronDown className="w-3.5 h-3.5" />
              </button>
              <div className="absolute top-full left-0 mt-1 w-44 bg-white dark:bg-dark-card border border-border-light dark:border-dark-border rounded-card shadow-card-hover z-30 hidden group-hover:block p-2">
                <button onClick={() => setTechFilter('')} className={cn('w-full text-left px-2 py-1.5 rounded text-sm', !techFilter && 'bg-teal-light dark:bg-brand-teal/20 text-brand-teal')}>All</button>
                {techniciansList.map(t => (
                  <button key={t} onClick={() => setTechFilter(t)} className={cn('w-full text-left px-2 py-1.5 rounded text-sm', techFilter === t && 'bg-teal-light dark:bg-brand-teal/20 text-brand-teal')}>{t}</button>
                ))}
              </div>
            </div>

            {hasFilters && (
              <button onClick={clearFilters} className="h-11 px-3 text-sm text-brand-teal hover:bg-teal-light dark:hover:bg-brand-teal/10 rounded-button transition-colors">
                Clear filters
              </button>
            )}
          </div>

          {/* View toggle + mobile filter */}
          <div className="flex items-center gap-2 ml-auto">
            <div className="hidden sm:flex items-center bg-[#F5F5F5] dark:bg-dark-border rounded-button p-0.5">
              <button onClick={() => setViewMode('table')} className={cn('p-2 rounded transition-colors', viewMode === 'table' ? 'bg-white dark:bg-dark-card shadow-sm' : 'text-text-muted')}>
                <LayoutList className="w-4 h-4" />
              </button>
              <button onClick={() => setViewMode('card')} className={cn('p-2 rounded transition-colors', viewMode === 'card' ? 'bg-white dark:bg-dark-card shadow-sm' : 'text-text-muted')}>
                <LayoutGrid className="w-4 h-4" />
              </button>
            </div>
            <button onClick={() => setFilterSheetOpen(true)} className="sm:hidden inline-flex items-center gap-1.5 h-11 px-3 border border-border-light dark:border-dark-border rounded-button text-sm text-text-secondary dark:text-dark-muted">
              <Filter className="w-4 h-4" /> Filters
            </button>
          </div>
        </div>

        {/* Active filter chips */}
        {hasFilters && (
          <div className="flex flex-wrap gap-2">
            {statusFilters.map(s => (
              <span key={s} className="inline-flex items-center gap-1 px-2.5 py-1 bg-teal-light dark:bg-brand-teal/20 text-brand-teal rounded-pill text-xs font-medium">
                {STATUS_LABELS[s]} <X className="w-3 h-3 cursor-pointer" onClick={() => toggleStatus(s)} />
              </span>
            ))}
            {deviceFilters.map(d => (
              <span key={d} className="inline-flex items-center gap-1 px-2.5 py-1 bg-teal-light dark:bg-brand-teal/20 text-brand-teal rounded-pill text-xs font-medium">
                {DEVICE_LABELS[d]} <X className="w-3 h-3 cursor-pointer" onClick={() => toggleDevice(d)} />
              </span>
            ))}
            {techFilter && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-teal-light dark:bg-brand-teal/20 text-brand-teal rounded-pill text-xs font-medium">
                {techFilter} <X className="w-3 h-3 cursor-pointer" onClick={() => setTechFilter('')} />
              </span>
            )}
            {search && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-teal-light dark:bg-brand-teal/20 text-brand-teal rounded-pill text-xs font-medium">
                &quot;{search}&quot; <X className="w-3 h-3 cursor-pointer" onClick={() => setSearch('')} />
              </span>
            )}
          </div>
        )}
      </div>

      {/* Content */}
      {loading ? (
        viewMode === 'table' ? <TableSkeleton /> : <CardSkeleton />
      ) : filtered.length === 0 ? (
        <EmptyState onClear={clearFilters} />
      ) : viewMode === 'table' ? (
        <TableView machines={paginated} sortField={sortField} sortDir={sortDir} onSort={toggleSort} onView={openDrawer} onEdit={openEditModal} />
      ) : (
        <CardView machines={paginated} onView={openDrawer} onEdit={openEditModal} />
      )}

      {/* Pagination */}
      {!loading && filtered.length > 0 && (
        <div className="flex items-center justify-between">
          <span className="text-small text-text-muted">
            Showing {((page - 1) * ITEMS_PER_PAGE) + 1}–{Math.min(page * ITEMS_PER_PAGE, filtered.length)} of {filtered.length}
          </span>
          <div className="flex items-center gap-1">
            <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="p-2 rounded-button border border-border-light dark:border-dark-border disabled:opacity-40 hover:bg-[#F9FAFB] dark:hover:bg-dark-border transition-colors">
              <ChevronLeft className="w-4 h-4" />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
              <button key={p} onClick={() => setPage(p)} className={cn('w-9 h-9 rounded-button text-sm font-medium transition-colors', page === p ? 'bg-brand-teal text-white' : 'border border-border-light dark:border-dark-border hover:bg-[#F9FAFB] dark:hover:bg-dark-border')}>
                {p}
              </button>
            ))}
            <button disabled={page >= totalPages} onClick={() => setPage(p => p + 1)} className="p-2 rounded-button border border-border-light dark:border-dark-border disabled:opacity-40 hover:bg-[#F9FAFB] dark:hover:bg-dark-border transition-colors">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Detail Drawer */}
      <AnimatePresence>
        {drawerOpen && selectedMachine && (
          <MachineDrawer
            machine={selectedMachine}
            onClose={() => setDrawerOpen(false)}
            onStatusChange={handleStatusChange}
            onDelete={handleDelete}
            onEdit={() => openEditModal(selectedMachine)}
            onGenerateQuote={(m) => { setQuoteModalMachine(m); setQuoteAmount(''); }}
          />
        )}
      </AnimatePresence>

      {/* Add/Edit Modal */}
      <AnimatePresence>
        {modalOpen && (
          <MachineModal
            machine={editingMachine}
            technicians={techniciansList}
            machineCount={machines.length}
            onClose={() => setModalOpen(false)}
            onSave={handleSaveMachine}
          />
        )}
      </AnimatePresence>

      {/* Mobile Filter Sheet */}
      <AnimatePresence>
        {filterSheetOpen && (
          <MobileFilterSheet
            statusFilters={statusFilters}
            deviceFilters={deviceFilters}
            techFilter={techFilter}
            technicians={techniciansList}
            onToggleStatus={toggleStatus}
            onToggleDevice={toggleDevice}
            onSetTech={setTechFilter}
            onClear={clearFilters}
            onClose={() => setFilterSheetOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deleteConfirmId && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
            onClick={() => setDeleteConfirmId(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="bg-white dark:bg-dark-card rounded-card border border-border-light dark:border-dark-border p-6 w-full max-w-sm"
              onClick={e => e.stopPropagation()}
            >
              <h3 className="text-h3 text-text-primary dark:text-dark-text mb-2">Delete Machine?</h3>
              <p className="text-sm text-text-muted mb-4">This action cannot be undone. The machine and all its data will be permanently removed.</p>
              <div className="flex justify-end gap-3">
                <button onClick={() => setDeleteConfirmId(null)} className="h-10 px-4 border border-border-light dark:border-dark-border rounded-button text-sm font-medium text-text-secondary dark:text-dark-muted hover:bg-brand-gray dark:hover:bg-dark-border transition-colors">
                  Cancel
                </button>
                <button onClick={confirmDelete} className="h-10 px-5 bg-[#ef4444] text-white rounded-button text-sm font-medium hover:opacity-90 transition-opacity">
                  Delete
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Generate Quote Modal */}
      <AnimatePresence>
        {quoteModalMachine && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
            onClick={() => setQuoteModalMachine(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="bg-white dark:bg-dark-card rounded-card border border-border-light dark:border-dark-border p-6 w-full max-w-sm"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-h3 text-text-primary dark:text-dark-text">Generate Quote</h3>
                <button onClick={() => setQuoteModalMachine(null)} className="p-1 rounded-md hover:bg-brand-gray dark:hover:bg-dark-border text-text-muted transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className="text-sm text-text-muted mb-3">{quoteModalMachine.clientName} — {quoteModalMachine.brand} {quoteModalMachine.model}</p>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  value={quoteAmount}
                  onChange={e => setQuoteAmount(e.target.value)}
                  placeholder="Enter amount"
                  className="flex-1 h-11 px-3 rounded-button border border-border-light dark:border-dark-border bg-transparent text-sm text-text-primary dark:text-dark-text focus:border-brand-teal outline-none transition-all"
                  autoFocus
                />
                <span className="text-sm text-text-muted">TND</span>
              </div>
              <div className="flex justify-end gap-3 mt-4">
                <button onClick={() => setQuoteModalMachine(null)} className="h-10 px-4 border border-border-light dark:border-dark-border rounded-button text-sm font-medium text-text-secondary dark:text-dark-muted hover:bg-brand-gray dark:hover:bg-dark-border transition-colors">
                  Cancel
                </button>
                <button onClick={() => {
                  const val = parseFloat(quoteAmount);
                  if (isNaN(val) || val <= 0) { showError('Invalid amount'); return; }
                  setMachines(prev => prev.map(m => m.id === quoteModalMachine.id ? { ...m, quote: val } : m));
                  if (selectedMachine?.id === quoteModalMachine.id) {
                    setSelectedMachine(prev => prev ? { ...prev, quote: val } : null);
                  }
                  setQuoteModalMachine(null);
                  showSuccess('Quote generated');
                }} className="h-10 px-5 bg-brand-teal text-white rounded-button text-sm font-medium hover:opacity-90 transition-opacity">
                  Generate
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ================================================================== */
/*  TABLE VIEW                                                         */
/* ================================================================== */

function TableView({
  machines, sortField, sortDir, onSort, onView, onEdit,
}: {
  machines: Machine[];
  sortField: string;
  sortDir: 'asc' | 'desc';
  onSort: (f: string) => void;
  onView: (m: Machine) => void;
  onEdit: (m: Machine) => void;
}) {
  const SortIcon = ({ field }: { field: string }) => (
    <ArrowUpDown className={cn('w-3.5 h-3.5 ml-1 inline', sortField === field && 'text-brand-teal')} />
  );

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="bg-white dark:bg-dark-card rounded-card border border-border-light dark:border-dark-border overflow-hidden"
    >
      <div className="overflow-x-auto scrollbar-thin">
        <table className="w-full">
          <thead>
            <tr className="bg-[#F9FAFB] dark:bg-dark-border border-b border-border-light dark:border-dark-border">
              {[
                { key: 'trackingCode', label: 'Tracking Code', w: 'w-[120px]' },
                { key: 'clientName', label: 'Client', w: 'w-[160px]' },
                { key: 'deviceType', label: 'Device', w: 'w-[140px]' },
                { key: 'brand', label: 'Brand', w: 'w-[100px]' },
                { key: 'status', label: 'Status', w: 'w-[120px]' },
                { key: 'technician', label: 'Technician', w: 'w-[130px]' },
                { key: 'dateReceived', label: 'Date', w: 'w-[100px]' },
                { key: 'actions', label: '', w: 'w-[80px]' },
              ].map(col => (
                <th
                  key={col.key}
                  className={cn('px-4 py-3 text-left text-xs font-medium text-text-muted uppercase tracking-wider', col.w)}
                  onClick={() => col.key !== 'actions' && onSort(col.key)}
                >
                  <span className={cn('inline-flex items-center cursor-pointer select-none', col.key === 'actions' && 'cursor-default')}>
                    {col.label}
                    {col.key !== 'actions' && <SortIcon field={col.key} />}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {machines.map((m, i) => (
              <motion.tr
                key={m.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03, duration: 0.2 }}
                className="border-b border-[#F3F4F6] dark:border-dark-border hover:bg-[#FAFAFA] dark:hover:bg-dark-border/50 transition-colors cursor-pointer group"
                onClick={() => onView(m)}
              >
                <td className="px-4 py-3">
                  <span className="font-mono text-sm font-semibold text-brand-teal">{m.trackingCode}</span>
                </td>
                <td className="px-4 py-3">
                  <div className="text-sm font-medium text-text-primary dark:text-dark-text">{m.clientName}</div>
                  <div className="text-xs text-text-muted">{m.phone}</div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    {(() => { const Icon = DEVICE_ICONS[m.deviceType] || Cpu; return <Icon className="w-4 h-4 text-text-muted flex-shrink-0" />; })()}
                    <span className="text-sm text-text-primary dark:text-dark-text capitalize">{m.brand} {m.model}</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-sm text-text-primary dark:text-dark-text">{m.brand}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={m.status} />
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold text-white flex-shrink-0" style={{ backgroundColor: avatarColor(m.technician) }}>
                      {getInitials(m.technician)}
                    </div>
                    <span className="text-sm text-text-secondary dark:text-dark-muted">{m.technician}</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-sm text-text-muted">{formatDate(m.dateReceived)}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity" onClick={e => e.stopPropagation()}>
                    <button onClick={() => onView(m)} className="p-1.5 rounded-button hover:bg-[#F5F5F5] dark:hover:bg-dark-border text-text-secondary dark:text-dark-muted transition-colors">
                      <Eye className="w-4 h-4" />
                    </button>
                    <button onClick={() => onEdit(m)} className="p-1.5 rounded-button hover:bg-[#F5F5F5] dark:hover:bg-dark-border text-text-secondary dark:text-dark-muted transition-colors">
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button onClick={() => showSuccess('More actions opened')} className="p-1.5 rounded-button hover:bg-[#F5F5F5] dark:hover:bg-dark-border text-text-secondary dark:text-dark-muted transition-colors">
                      <MoreHorizontal className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>
    </motion.div>
  );
}

/* ================================================================== */
/*  CARD VIEW (mobile / optional desktop)                              */
/* ================================================================== */

function CardView({ machines, onView, onEdit }: { machines: Machine[]; onView: (m: Machine) => void; onEdit: (m: Machine) => void }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {machines.map((m, i) => (
        <motion.div
          key={m.id}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.05, duration: 0.3 }}
          className="bg-white dark:bg-dark-card rounded-card border border-border-light dark:border-dark-border p-4 cursor-pointer card-hover"
          onClick={() => onView(m)}
        >
          <div className="flex items-start justify-between mb-3">
            <div>
              <span className="font-mono text-sm font-semibold text-brand-teal">{m.trackingCode}</span>
              <div className="text-sm font-medium text-text-primary dark:text-dark-text mt-0.5">{m.clientName}</div>
            </div>
            <StatusBadge status={m.status} />
          </div>
          <div className="flex items-center gap-2 mb-2">
            {(() => { const Icon = DEVICE_ICONS[m.deviceType] || Cpu; return <Icon className="w-4 h-4 text-text-muted" />; })()}
            <span className="text-sm text-text-secondary dark:text-dark-muted capitalize">{m.brand} {m.model}</span>
          </div>
          <div className="flex items-center gap-2 mb-3">
            <div className="w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold text-white" style={{ backgroundColor: avatarColor(m.technician) }}>
              {getInitials(m.technician)}
            </div>
            <span className="text-xs text-text-muted">{m.technician}</span>
            <span className="text-xs text-text-muted ml-auto">{formatDate(m.dateReceived)}</span>
          </div>
          <div className="flex items-center justify-between pt-3 border-t border-border-light dark:border-dark-border">
            <span className="text-sm font-medium text-text-primary dark:text-dark-text">
              {m.quote ? `${m.quote} TND` : <span className="text-text-muted text-xs">Pending</span>}
            </span>
            <div className="flex items-center gap-1">
              <button onClick={e => { e.stopPropagation(); onView(m); }} className="p-1.5 rounded-button hover:bg-[#F5F5F5] dark:hover:bg-dark-border text-text-secondary transition-colors">
                <Eye className="w-4 h-4" />
              </button>
              <button onClick={e => { e.stopPropagation(); onEdit(m); }} className="p-1.5 rounded-button hover:bg-[#F5F5F5] dark:hover:bg-dark-border text-text-secondary transition-colors">
                <Pencil className="w-4 h-4" />
              </button>
            </div>
          </div>
        </motion.div>
      ))}
    </div>
  );
}

/* ================================================================== */
/*  MACHINE DETAIL DRAWER                                              */
/* ================================================================== */

function MachineDrawer({
  machine, onClose, onStatusChange, onDelete, onEdit, onGenerateQuote,
}: {
  machine: Machine;
  onClose: () => void;
  onStatusChange: (id: string, s: Status) => void;
  onDelete: (id: string) => void;
  onEdit: () => void;
  onGenerateQuote: (m: Machine) => void;
}) {
  const [statusDropdownOpen, setStatusDropdownOpen] = useState(false);
  const [diagnosis, setDiagnosis] = useState(machine.diagnosis || '');
  const [noteText, setNoteText] = useState('');
  const [notes, setNotes] = useState<Note[]>(machine.notes || []);

  const handleAddNote = () => {
    if (!noteText.trim()) return;
    const newNote: Note = { id: `n${Date.now()}`, text: noteText, createdAt: new Date(), author: 'Admin HakaTech' };
    setNotes(prev => [newNote, ...prev]);
    setNoteText('');
    showSuccess('Note added');
  };

  const handleSaveDiagnosis = () => {
    showSuccess('Diagnosis saved');
  };

  const timelineStatuses = useMemo(() => {
    const idx = STATUS_ORDER.indexOf(machine.status);
    return STATUS_ORDER.slice(0, idx + 1).map((s, i) => ({
      status: s,
      label: STATUS_LABELS[s],
      date: i === idx ? machine.dateReceived : new Date(machine.dateReceived.getTime() + i * 86400000),
      isCurrent: i === idx,
      technician: machine.technician,
    }));
  }, [machine]);

  return (
    <>
      {/* Overlay */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40"
        onClick={onClose}
      />
      {/* Panel */}
      <motion.div
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'tween', duration: 0.3, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] }}
        className="fixed right-0 top-0 bottom-0 w-full sm:w-[480px] bg-white dark:bg-dark-card z-50 shadow-xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="flex-shrink-0 h-14 flex items-center justify-between px-4 border-b border-border-light dark:border-dark-border">
          <div className="flex items-center gap-3">
            <span className="font-mono text-lg font-bold text-brand-teal">{machine.trackingCode}</span>
            <StatusBadge status={machine.status} />
          </div>
          <div className="flex items-center gap-1">
            <button onClick={onEdit} className="p-2 rounded-button hover:bg-[#F5F5F5] dark:hover:bg-dark-border text-text-secondary transition-colors">
              <Pencil className="w-4 h-4" />
            </button>
            <button onClick={onClose} className="p-2 rounded-button hover:bg-[#F5F5F5] dark:hover:bg-dark-border text-text-secondary transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto scrollbar-thin p-4 space-y-5">
          {/* Client Info */}
          <section>
            <h3 className="text-h3 text-text-primary dark:text-dark-text mb-3">Client Information</h3>
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm">
                <User className="w-4 h-4 text-text-muted flex-shrink-0" />
                <span className="text-text-primary dark:text-dark-text font-medium">{machine.clientName}</span>
              </div>
              <a href={`https://wa.me/${machine.phone.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm text-brand-teal hover:underline">
                <Phone className="w-4 h-4 flex-shrink-0" />
                {machine.phone}
              </a>
            </div>
          </section>

          {/* Machine Details */}
          <section>
            <h3 className="text-h3 text-text-primary dark:text-dark-text mb-3">Machine Details</h3>
            <div className="bg-[#F9FAFB] dark:bg-dark-border rounded-card p-3 space-y-2">
              <div className="flex items-center gap-2 text-sm">
                {(() => { const Icon = DEVICE_ICONS[machine.deviceType] || Cpu; return <Icon className="w-4 h-4 text-text-muted" />; })()}
                <span className="text-text-muted capitalize">{machine.deviceType}</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Hash className="w-4 h-4 text-text-muted" />
                <span className="text-text-primary dark:text-dark-text">{machine.brand} {machine.model}</span>
              </div>
              {machine.serialNumber && (
                <div className="flex items-center gap-2 text-sm">
                  <Hash className="w-4 h-4 text-text-muted" />
                  <span className="text-text-secondary dark:text-dark-muted">S/N: {machine.serialNumber}</span>
                </div>
              )}
              <div className="flex items-start gap-2 text-sm">
                <FileText className="w-4 h-4 text-text-muted flex-shrink-0 mt-0.5" />
                <span className="text-text-secondary dark:text-dark-muted">{machine.problemDescription}</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Calendar className="w-4 h-4 text-text-muted" />
                <span className="text-text-muted">Received {formatDateFull(machine.dateReceived)}</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <User className="w-4 h-4 text-text-muted" />
                <span className="text-text-secondary dark:text-dark-muted">{machine.technician}</span>
              </div>
            </div>
          </section>

          {/* Status Timeline */}
          <section>
            <h3 className="text-h3 text-text-primary dark:text-dark-text mb-3">Status Timeline</h3>
            <div className="space-y-0">
              {timelineStatuses.map((item, i) => (
                <div key={item.status} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <div
                      className={cn('w-3 h-3 rounded-full border-2 flex-shrink-0', item.isCurrent ? 'border-brand-teal bg-brand-teal' : 'border-brand-teal bg-white dark:bg-dark-card')}
                    />
                    {i < timelineStatuses.length - 1 && <div className="w-px flex-1 bg-border-light dark:bg-dark-border my-1" />}
                  </div>
                  <div className={cn('pb-4', item.isCurrent && '-mt-0.5')}>
                    <div className="flex items-center gap-2">
                      <span className={cn('text-sm font-medium', item.isCurrent ? 'text-brand-teal' : 'text-text-primary dark:text-dark-text')}>{item.label}</span>
                      {item.isCurrent && <span className="text-[10px] bg-teal-light dark:bg-brand-teal/20 text-brand-teal px-1.5 py-0.5 rounded font-medium">Current</span>}
                    </div>
                    <div className="text-xs text-text-muted">{formatDateFull(item.date)} — {item.technician}</div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Quote Section */}
          <section>
            <h3 className="text-h3 text-text-primary dark:text-dark-text mb-3">Quote</h3>
            <div className="bg-[#F9FAFB] dark:bg-dark-border rounded-card p-3 space-y-2">
              {machine.quote ? (
                <>
                  <div className="flex justify-between text-sm">
                    <span className="text-text-muted">Estimated Price</span>
                    <span className="font-semibold text-text-primary dark:text-dark-text">{machine.quote} TND</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-text-muted">Status</span>
                    <span className={cn('text-xs font-medium px-2 py-0.5 rounded', machine.quoteApproved ? 'bg-success-bg text-[#166534]' : 'bg-[#FFEDD5] text-[#9A3412]')}>
                      {machine.quoteApproved ? 'Approved' : 'Pending'}
                    </span>
                  </div>
                  <div className="flex gap-2 mt-2">
                    {!machine.quoteApproved && (
                      <button onClick={() => showSuccess('Quote sent to client')} className="flex-1 h-9 bg-brand-teal text-white rounded-button text-sm font-medium hover:opacity-90 transition-opacity">
                        Send Quote
                      </button>
                    )}
                    <button onClick={() => window.print()} className="flex-1 h-9 border border-border-light dark:border-dark-border rounded-button text-sm font-medium text-text-secondary dark:text-dark-muted hover:bg-[#F5F5F5] dark:hover:bg-dark-border transition-colors">
                      Print Label
                    </button>
                  </div>
                </>
              ) : (
                <div className="text-center py-3">
                  <DollarSign className="w-8 h-8 text-text-muted mx-auto mb-2" />
                  <p className="text-sm text-text-muted mb-2">No quote generated yet</p>
                  <button onClick={() => onGenerateQuote(machine)} className="h-9 px-4 bg-brand-teal text-white rounded-button text-sm font-medium hover:opacity-90 transition-opacity">
                    Generate Quote
                  </button>
                </div>
              )}
            </div>
          </section>

          {/* Diagnosis */}
          <section>
            <h3 className="text-h3 text-text-primary dark:text-dark-text mb-3">Diagnosis</h3>
            <textarea
              value={diagnosis}
              onChange={e => setDiagnosis(e.target.value)}
              rows={3}
              placeholder="Enter diagnosis notes..."
              className="w-full rounded-button border border-border-light dark:border-dark-border bg-transparent p-3 text-sm text-text-primary dark:text-dark-text placeholder:text-text-muted focus:border-brand-teal focus:ring-[3px] focus:ring-brand-teal/15 outline-none resize-none transition-all"
            />
            <button onClick={handleSaveDiagnosis} className="mt-2 inline-flex items-center gap-1.5 h-9 px-4 bg-brand-teal text-white rounded-button text-sm font-medium hover:opacity-90 transition-opacity">
              <Save className="w-4 h-4" /> Save Diagnosis
            </button>
          </section>

          {/* Notes */}
          <section>
            <h3 className="text-h3 text-text-primary dark:text-dark-text mb-3">Notes</h3>
            <div className="space-y-2 mb-3">
              {notes.map(n => (
                <div key={n.id} className="bg-[#F9FAFB] dark:bg-dark-border rounded-card p-3">
                  <p className="text-sm text-text-primary dark:text-dark-text">{n.text}</p>
                  <div className="flex items-center gap-2 mt-1 text-xs text-text-muted">
                    <span>{n.author}</span>
                    <span>·</span>
                    <span>{formatDate(n.createdAt)}</span>
                  </div>
                </div>
              ))}
              {notes.length === 0 && <p className="text-sm text-text-muted text-center py-3">No notes yet</p>}
            </div>
            <div className="flex gap-2">
              <input
                value={noteText}
                onChange={e => setNoteText(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleAddNote()}
                placeholder="Add a note..."
                className="flex-1 h-10 px-3 rounded-button border border-border-light dark:border-dark-border bg-transparent text-sm text-text-primary dark:text-dark-text placeholder:text-text-muted focus:border-brand-teal focus:ring-[3px] focus:ring-brand-teal/15 outline-none transition-all"
              />
              <button onClick={handleAddNote} className="h-10 px-3 bg-brand-teal text-white rounded-button hover:opacity-90 transition-opacity">
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </section>
        </div>

        {/* Quick Actions Footer */}
        <div className="flex-shrink-0 p-3 border-t border-border-light dark:border-dark-border bg-white dark:bg-dark-card">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <button
                onClick={() => setStatusDropdownOpen(!statusDropdownOpen)}
                className="w-full h-10 flex items-center justify-center gap-1.5 bg-brand-teal text-white rounded-button text-sm font-medium hover:opacity-90 transition-opacity"
              >
                Change Status <ChevronDown className="w-4 h-4" />
              </button>
              {statusDropdownOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setStatusDropdownOpen(false)} />
                  <div className="absolute bottom-full left-0 right-0 mb-1 bg-white dark:bg-dark-card border border-border-light dark:border-dark-border rounded-card shadow-card-hover z-20 p-1">
                    {STATUS_ORDER.map(s => (
                      <button
                        key={s}
                        onClick={() => { onStatusChange(machine.id, s); setStatusDropdownOpen(false); }}
                        className={cn('w-full text-left px-3 py-2 rounded text-sm hover:bg-[#F9FAFB] dark:hover:bg-dark-border transition-colors', machine.status === s && 'bg-teal-light dark:bg-brand-teal/20 text-brand-teal font-medium')}
                      >
                        {STATUS_LABELS[s]}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
            <button onClick={() => window.print()} className="h-10 px-3 border border-border-light dark:border-dark-border rounded-button text-sm text-text-secondary dark:text-dark-muted hover:bg-[#F5F5F5] dark:hover:bg-dark-border transition-colors">
              <PrinterIcon className="w-4 h-4" />
            </button>
            <button onClick={() => onDelete(machine.id)} className="h-10 px-3 border border-[#FECACA] text-[#DC2626] rounded-button text-sm hover:bg-[#FEE2E2] transition-colors">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </motion.div>
    </>
  );
}

/* ================================================================== */
/*  ADD/EDIT MACHINE MODAL                                             */
/* ================================================================== */

function MachineModal({ machine, technicians, machineCount, onClose, onSave }: {
  machine: Machine | null;
  technicians: string[];
  machineCount: number;
  onClose: () => void;
  onSave: (m: Machine) => void;
}) {
  const [clientName, setClientName] = useState(machine?.clientName || '');
  const [phone, setPhone] = useState(machine?.phone || '+216 ');
  const [deviceType, setDeviceType] = useState<string>(machine?.deviceType || 'laptop');
  const [brand, setBrand] = useState(machine?.brand || '');
  const [model, setModel] = useState(machine?.model || '');
  const [serialNumber, setSerialNumber] = useState(machine?.serialNumber || '');
  const [problemDescription, setProblemDescription] = useState(machine?.problemDescription || '');
  const [technician, setTechnician] = useState(machine?.technician || technicians[0] || '');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const isEdit = !!machine;

  const validate = () => {
    const e: Record<string, string> = {};
    if (!clientName.trim()) e.clientName = 'Required';
    if (!phone.trim() || phone.length < 8) e.phone = 'Valid phone required';
    if (!brand.trim()) e.brand = 'Required';
    if (!model.trim()) e.model = 'Required';
    if (!problemDescription.trim()) e.problemDescription = 'Required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;
    const newMachine: Machine = {
      id: machine?.id || `m${Date.now()}`,
      trackingCode: machine?.trackingCode || generateTrackingCode(machineCount),
      clientName: clientName.trim(),
      phone: phone.trim(),
      deviceType: deviceType as Machine['deviceType'],
      brand: brand.trim(),
      model: model.trim(),
      serialNumber: serialNumber.trim() || undefined,
      problemDescription: problemDescription.trim(),
      status: machine?.status || 'received',
      technician,
      dateReceived: machine?.dateReceived || new Date(),
      notes: machine?.notes || [],
      partsUsed: machine?.partsUsed || [],
      quote: machine?.quote,
      quoteApproved: machine?.quoteApproved,
      diagnosis: machine?.diagnosis,
    };
    onSave(newMachine);
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40"
        onClick={onClose}
      />
      <div className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] }}
          className="w-full sm:max-w-[560px] sm:max-h-[85vh] h-full sm:h-auto bg-white dark:bg-dark-card sm:rounded-card shadow-xl flex flex-col overflow-hidden"
        >
        {/* Header */}
        <div className="flex-shrink-0 h-14 flex items-center justify-between px-4 border-b border-border-light dark:border-dark-border">
          <h2 className="text-h2 text-text-primary dark:text-dark-text">{isEdit ? 'Edit Machine' : 'Add New Machine'}</h2>
          <button onClick={onClose} className="p-2 rounded-button hover:bg-[#F5F5F5] dark:hover:bg-dark-border text-text-secondary transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <div className="flex-1 overflow-y-auto scrollbar-thin p-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Client Name */}
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-text-primary dark:text-dark-text mb-1">Client Name *</label>
              <input
                value={clientName}
                onChange={e => setClientName(e.target.value)}
                placeholder="Full name"
                className={cn('w-full h-11 px-3 rounded-button border bg-transparent text-sm text-text-primary dark:text-dark-text placeholder:text-text-muted focus:border-brand-teal focus:ring-[3px] focus:ring-brand-teal/15 outline-none transition-all', errors.clientName ? 'border-[#EF4444]' : 'border-border-light dark:border-dark-border')}
              />
              {errors.clientName && <span className="text-xs text-[#EF4444] mt-1">{errors.clientName}</span>}
            </div>

            {/* Phone */}
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-text-primary dark:text-dark-text mb-1">Phone *</label>
              <input
                value={phone}
                onChange={e => setPhone(e.target.value)}
                placeholder="+216 XX XXX XXX"
                className={cn('w-full h-11 px-3 rounded-button border bg-transparent text-sm text-text-primary dark:text-dark-text placeholder:text-text-muted focus:border-brand-teal focus:ring-[3px] focus:ring-brand-teal/15 outline-none transition-all', errors.phone ? 'border-[#EF4444]' : 'border-border-light dark:border-dark-border')}
              />
              {errors.phone && <span className="text-xs text-[#EF4444] mt-1">{errors.phone}</span>}
            </div>

            {/* Device Type */}
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-text-primary dark:text-dark-text mb-2">Device Type</label>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {DEVICE_TYPES.map(d => {
                  const Icon = DEVICE_ICONS[d] || Cpu;
                  return (
                    <button
                      key={d}
                      onClick={() => setDeviceType(d)}
                      className={cn('flex flex-col items-center gap-1 py-2 px-1 rounded-button border text-xs font-medium transition-all', deviceType === d ? 'border-brand-teal bg-teal-light dark:bg-brand-teal/20 text-brand-teal' : 'border-border-light dark:border-dark-border text-text-secondary dark:text-dark-muted hover:border-brand-teal')}
                    >
                      <Icon className="w-5 h-5" />
                      {DEVICE_LABELS[d]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Brand */}
            <div>
              <label className="block text-sm font-medium text-text-primary dark:text-dark-text mb-1">Brand *</label>
              <input
                value={brand}
                onChange={e => setBrand(e.target.value)}
                placeholder="e.g. HP, Dell"
                className={cn('w-full h-11 px-3 rounded-button border bg-transparent text-sm text-text-primary dark:text-dark-text placeholder:text-text-muted focus:border-brand-teal focus:ring-[3px] focus:ring-brand-teal/15 outline-none transition-all', errors.brand ? 'border-[#EF4444]' : 'border-border-light dark:border-dark-border')}
              />
              {errors.brand && <span className="text-xs text-[#EF4444] mt-1">{errors.brand}</span>}
            </div>

            {/* Model */}
            <div>
              <label className="block text-sm font-medium text-text-primary dark:text-dark-text mb-1">Model *</label>
              <input
                value={model}
                onChange={e => setModel(e.target.value)}
                placeholder="e.g. Pavilion 15"
                className={cn('w-full h-11 px-3 rounded-button border bg-transparent text-sm text-text-primary dark:text-dark-text placeholder:text-text-muted focus:border-brand-teal focus:ring-[3px] focus:ring-brand-teal/15 outline-none transition-all', errors.model ? 'border-[#EF4444]' : 'border-border-light dark:border-dark-border')}
              />
              {errors.model && <span className="text-xs text-[#EF4444] mt-1">{errors.model}</span>}
            </div>

            {/* Serial */}
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-text-primary dark:text-dark-text mb-1">Serial Number</label>
              <input
                value={serialNumber}
                onChange={e => setSerialNumber(e.target.value)}
                placeholder="Optional"
                className="w-full h-11 px-3 rounded-button border border-border-light dark:border-dark-border bg-transparent text-sm text-text-primary dark:text-dark-text placeholder:text-text-muted focus:border-brand-teal focus:ring-[3px] focus:ring-brand-teal/15 outline-none transition-all"
              />
            </div>

            {/* Problem */}
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-text-primary dark:text-dark-text mb-1">Problem Description *</label>
              <textarea
                value={problemDescription}
                onChange={e => setProblemDescription(e.target.value)}
                rows={4}
                placeholder="Describe the problem..."
                className={cn('w-full rounded-button border bg-transparent p-3 text-sm text-text-primary dark:text-dark-text placeholder:text-text-muted focus:border-brand-teal focus:ring-[3px] focus:ring-brand-teal/15 outline-none resize-none transition-all', errors.problemDescription ? 'border-[#EF4444]' : 'border-border-light dark:border-dark-border')}
              />
              {errors.problemDescription && <span className="text-xs text-[#EF4444] mt-1">{errors.problemDescription}</span>}
            </div>

            {/* Technician */}
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-text-primary dark:text-dark-text mb-1">Technician</label>
              <select
                value={technician}
                onChange={e => setTechnician(e.target.value)}
                className="w-full h-11 px-3 rounded-button border border-border-light dark:border-dark-border bg-transparent text-sm text-text-primary dark:text-dark-text focus:border-brand-teal focus:ring-[3px] focus:ring-brand-teal/15 outline-none transition-all"
              >
                {technicians.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>

            {/* Tracking code (read-only for new) */}
            {!isEdit && (
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-text-primary dark:text-dark-text mb-1">Tracking Code</label>
                <div className="h-11 px-3 rounded-button border border-border-light dark:border-dark-border bg-[#F9FAFB] dark:bg-dark-border flex items-center text-sm font-mono text-text-muted">
                  {generateTrackingCode(machineCount)} <span className="text-text-muted text-xs ml-2">(auto-generated)</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex-shrink-0 p-4 border-t border-border-light dark:border-dark-border flex gap-3 justify-end">
          <button onClick={onClose} className="h-11 px-5 border border-border-light dark:border-dark-border rounded-button text-sm font-medium text-text-secondary dark:text-dark-muted hover:bg-[#F5F5F5] dark:hover:bg-dark-border transition-colors">
            Cancel
          </button>
          <button onClick={handleSubmit} className="h-11 px-5 bg-brand-teal text-white rounded-button text-sm font-medium hover:opacity-90 active:scale-[0.97] transition-all">
            {isEdit ? 'Save Changes' : 'Create Machine'}
          </button>
        </div>
      </motion.div>
      </div>
    </>
  );
}

/* ================================================================== */
/*  MOBILE FILTER SHEET                                                */
/* ================================================================== */

function MobileFilterSheet({
  statusFilters, deviceFilters, techFilter, technicians,
  onToggleStatus, onToggleDevice, onSetTech, onClear, onClose,
}: {
  statusFilters: string[];
  deviceFilters: string[];
  techFilter: string;
  technicians: string[];
  onToggleStatus: (s: string) => void;
  onToggleDevice: (d: string) => void;
  onSetTech: (t: string) => void;
  onClear: () => void;
  onClose: () => void;
}) {
  return (
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/40 z-40"
        onClick={onClose}
      />
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'tween', duration: 0.3, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] }}
        className="fixed bottom-0 left-0 right-0 bg-white dark:bg-dark-card rounded-t-2xl z-50 max-h-[80vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between p-4 border-b border-border-light dark:border-dark-border">
          <h3 className="text-h3 text-text-primary dark:text-dark-text">Filters</h3>
          <button onClick={onClose} className="p-2 rounded-button hover:bg-[#F5F5F5] dark:hover:bg-dark-border">
            <X className="w-5 h-5 text-text-secondary" />
          </button>
        </div>
        <div className="p-4 space-y-5">
          {/* Status */}
          <div>
            <label className="text-sm font-medium text-text-primary dark:text-dark-text mb-2 block">Status</label>
            <div className="flex flex-wrap gap-2">
              {STATUS_ORDER.map(s => (
                <button
                  key={s}
                  onClick={() => onToggleStatus(s)}
                  className={cn('px-3 py-1.5 rounded-pill text-xs font-medium border transition-colors', statusFilters.includes(s) ? 'border-brand-teal bg-teal-light dark:bg-brand-teal/20 text-brand-teal' : 'border-border-light dark:border-dark-border text-text-secondary dark:text-dark-muted')}
                >
                  {STATUS_LABELS[s]}
                </button>
              ))}
            </div>
          </div>
          {/* Device */}
          <div>
            <label className="text-sm font-medium text-text-primary dark:text-dark-text mb-2 block">Device Type</label>
            <div className="flex flex-wrap gap-2">
              {DEVICE_TYPES.map(d => (
                <button
                  key={d}
                  onClick={() => onToggleDevice(d)}
                  className={cn('px-3 py-1.5 rounded-pill text-xs font-medium border transition-colors', deviceFilters.includes(d) ? 'border-brand-teal bg-teal-light dark:bg-brand-teal/20 text-brand-teal' : 'border-border-light dark:border-dark-border text-text-secondary dark:text-dark-muted')}
                >
                  {DEVICE_LABELS[d]}
                </button>
              ))}
            </div>
          </div>
          {/* Technician */}
          <div>
            <label className="text-sm font-medium text-text-primary dark:text-dark-text mb-2 block">Technician</label>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => onSetTech('')} className={cn('px-3 py-1.5 rounded-pill text-xs font-medium border transition-colors', !techFilter ? 'border-brand-teal bg-teal-light dark:bg-brand-teal/20 text-brand-teal' : 'border-border-light dark:border-dark-border text-text-secondary dark:text-dark-muted')}>
                All
              </button>
              {technicians.map(t => (
                <button key={t} onClick={() => onSetTech(t)} className={cn('px-3 py-1.5 rounded-pill text-xs font-medium border transition-colors', techFilter === t ? 'border-brand-teal bg-teal-light dark:bg-brand-teal/20 text-brand-teal' : 'border-border-light dark:border-dark-border text-text-secondary dark:text-dark-muted')}>
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="p-4 border-t border-border-light dark:border-dark-border flex gap-3">
          <button onClick={onClear} className="flex-1 h-11 border border-border-light dark:border-dark-border rounded-button text-sm font-medium text-text-secondary dark:text-dark-muted">
            Clear All
          </button>
          <button onClick={onClose} className="flex-1 h-11 bg-brand-teal text-white rounded-button text-sm font-medium">
            Apply
          </button>
        </div>
      </motion.div>
    </>
  );
}
