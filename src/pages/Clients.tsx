import { useState, useEffect, useMemo, useCallback } from 'react';
import { toast } from 'sonner';
import { format, formatDistanceToNow } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, Plus, X, Phone, Mail, MapPin, Calendar, Cpu,
  Users, DollarSign, Wrench, Clock, MessageCircle, Pencil,
  ArrowUpRight, ChevronRight, Trash2, StickyNote, CheckCircle2,
  Hash, FileText, User, ChevronLeft, ChevronDown,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import StatusBadge from '@/components/StatusBadge';
import { getClients, getMachines, addClient, updateClient, deleteClient } from '@/lib/mockApi';
import type { Client, Machine, Status } from '@/types';

/* ------------------------------------------------------------------ */
/*  Constants                                                          */
/* ------------------------------------------------------------------ */

const DEVICE_ICONS: Record<string, typeof Cpu> = {};

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

function getInitials(name: string) {
  return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
}

function avatarColor(name: string) {
  const colors = ['#48babb', '#3b82f6', '#a855f7', '#f97316', '#22c55e', '#ef4444', '#8b5cf6', '#14b8a6', '#0ea5e9', '#f59e0b'];
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return colors[Math.abs(hash) % colors.length];
}

function formatDate(d: Date) {
  try { return formatDistanceToNow(d, { addSuffix: true }); } catch { return ''; }
}

function formatDateFull(d: Date) {
  try { return format(d, 'MMM d, yyyy'); } catch { return ''; }
}

function showSuccess(msg: string) { toast.success(msg); }
function showError(msg: string) { toast.error(msg); }

const isActiveStatus = (s: Status) => ['received', 'in_diagnosis', 'waiting_parts', 'in_repair', 'urgent'].includes(s);

/* ================================================================== */
/*  SKELETONS                                                          */
/* ================================================================== */

function CardSkeleton() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="bg-white dark:bg-dark-card rounded-card border border-border-light dark:border-dark-border p-5 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full skeleton-shimmer flex-shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-32 skeleton-shimmer rounded" />
              <div className="h-3 w-24 skeleton-shimmer rounded" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div className="h-8 skeleton-shimmer rounded" />
            <div className="h-8 skeleton-shimmer rounded" />
            <div className="h-8 skeleton-shimmer rounded" />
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
      <img src="/empty-state-clients.svg" alt="No clients" className="w-48 h-48 mb-4 opacity-60" />
      <h3 className="text-h3 text-text-primary dark:text-dark-text mb-2">No clients found</h3>
      <p className="text-body text-text-secondary dark:text-dark-muted mb-4">Try adjusting your search</p>
      <button onClick={onClear} className="px-4 py-2 bg-brand-teal text-white rounded-button text-sm font-medium hover:opacity-90 transition-opacity">
        Clear search
      </button>
    </motion.div>
  );
}

/* ================================================================== */
/*  MAIN COMPONENT                                                     */
/* ================================================================== */

export default function Clients() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [allMachines, setAllMachines] = useState<Machine[]>([]);

  /* Fetch data */
  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const [c, m] = await Promise.all([getClients(), getMachines()]);
        if (!cancelled) {
          setClients(c);
          setAllMachines(m);
        }
      } catch {
        if (!cancelled) showError('Failed to load clients');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, []);

  /* Filtered clients */
  const filtered = useMemo(() => {
    if (!search.trim()) return clients;
    const q = search.toLowerCase();
    return clients.filter(c =>
      c.name.toLowerCase().includes(q) ||
      c.phone.toLowerCase().includes(q) ||
      c.email?.toLowerCase().includes(q)
    );
  }, [clients, search]);

  /* Stats */
  const stats = useMemo(() => {
    const totalClients = clients.length;
    const activeClients = clients.filter(c =>
      c.machines.some(m => isActiveStatus(m.status))
    ).length;
    const totalRevenue = clients.reduce((sum, c) => sum + (c.totalSpent || 0), 0);
    return { totalClients, activeClients, totalRevenue };
  }, [clients]);

  const openDrawer = (c: Client) => { setSelectedClient(c); setDrawerOpen(true); };
  const openAddModal = () => { setEditingClient(null); setModalOpen(true); };
  const openEditModal = (c: Client) => { setEditingClient(c); setModalOpen(true); };

  const handleSaveClient = async (client: Client) => {
    try {
      if (editingClient) {
        await updateClient(client);
        setClients(prev => prev.map(c => c.id === client.id ? client : c));
        showSuccess('Client updated');
      } else {
        await addClient(client);
        setClients(prev => [client, ...prev]);
        showSuccess('Client added');
      }
      setModalOpen(false);
    } catch {
      showError('Failed to save client');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteClient(id);
      setClients(prev => prev.filter(c => c.id !== id));
      setDrawerOpen(false);
      setSelectedClient(null);
      showSuccess('Client deleted');
    } catch {
      showError('Failed to delete client');
    }
  };

  return (
    <div className="space-y-4">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-h1 text-text-primary dark:text-dark-text">Clients</h1>
          <p className="text-body text-text-secondary dark:text-dark-muted mt-1">{stats.totalClients} clients</p>
        </div>
        <button
          onClick={openAddModal}
          className="inline-flex items-center gap-2 h-11 px-5 bg-brand-teal text-white rounded-button text-sm font-medium hover:opacity-90 active:scale-[0.97] transition-all self-start"
        >
          <Plus className="w-4 h-4" /> Add Client
        </button>
      </div>

      {/* Search & Stats */}
      <div className="bg-white dark:bg-dark-card rounded-card border border-border-light dark:border-dark-border p-4 space-y-4">
        {/* Stats Row */}
        <div className="grid grid-cols-3 gap-3">
          <div className="text-center">
            <div className="text-xl font-bold text-text-primary dark:text-dark-text">{stats.totalClients}</div>
            <div className="text-xs text-text-muted">Total Clients</div>
          </div>
          <div className="text-center">
            <div className="text-xl font-bold text-brand-teal">{stats.activeClients}</div>
            <div className="text-xs text-text-muted">Active</div>
          </div>
          <div className="text-center">
            <div className="text-xl font-bold text-[#22c55e]">{stats.totalRevenue} TND</div>
            <div className="text-xs text-text-muted">Total Revenue</div>
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by name or phone..."
            className="w-full h-11 pl-10 pr-10 rounded-button border border-border-light dark:border-dark-border bg-transparent text-sm text-text-primary dark:text-dark-text placeholder:text-text-muted focus:border-brand-teal focus:ring-[3px] focus:ring-brand-teal/15 outline-none transition-all"
          />
          {search && (
            <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Client Grid */}
      {loading ? (
        <CardSkeleton />
      ) : filtered.length === 0 ? (
        <EmptyState onClear={() => setSearch('')} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((client, i) => (
            <ClientCard
              key={client.id}
              client={client}
              index={i}
              onClick={() => openDrawer(client)}
              onEdit={() => openEditModal(client)}
            />
          ))}
        </div>
      )}

      {/* Detail Drawer */}
      <AnimatePresence>
        {drawerOpen && selectedClient && (
          <ClientDrawer
            client={selectedClient}
            allMachines={allMachines}
            onClose={() => setDrawerOpen(false)}
            onEdit={() => openEditModal(selectedClient)}
            onDelete={handleDelete}
          />
        )}
      </AnimatePresence>

      {/* Add/Edit Modal */}
      <AnimatePresence>
        {modalOpen && (
          <ClientModal
            client={editingClient}
            onClose={() => setModalOpen(false)}
            onSave={handleSaveClient}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

/* ================================================================== */
/*  CLIENT CARD                                                        */
/* ================================================================== */

function ClientCard({ client, index, onClick, onEdit }: {
  client: Client;
  index: number;
  onClick: () => void;
  onEdit: () => void;
}) {
  const hasUrgent = client.machines.some(m => m.status === 'urgent');
  const recentMachines = client.machines.slice(0, 3);
  const bgColor = avatarColor(client.name);

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06, duration: 0.3 }}
      onClick={onClick}
      className={cn(
        'bg-white dark:bg-dark-card rounded-card border p-5 cursor-pointer card-hover transition-all',
        hasUrgent ? 'border-t-[3px] border-t-[#EF4444] border-border-light dark:border-dark-border' : 'border-border-light dark:border-dark-border',
      )}
    >
      {/* Top: Avatar + Name */}
      <div className="flex items-start gap-3 mb-3">
        <div
          className="w-12 h-12 rounded-full flex items-center justify-center text-sm font-bold text-white flex-shrink-0"
          style={{ backgroundColor: bgColor }}
        >
          {getInitials(client.name)}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-semibold text-text-primary dark:text-dark-text truncate">{client.name}</h3>
          <a
            href={`https://wa.me/${client.phone.replace(/\D/g, '')}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={e => e.stopPropagation()}
            className="inline-flex items-center gap-1 text-sm text-brand-teal hover:underline"
          >
            <MessageCircle className="w-3.5 h-3.5 text-[#25D366]" />
            {client.phone}
          </a>
          {client.email && (
            <div className="text-xs text-text-muted truncate mt-0.5">{client.email}</div>
          )}
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-3 gap-2 mb-3 py-2 border-y border-border-light dark:border-dark-border">
        <div className="text-center">
          <div className="flex items-center justify-center gap-1 text-text-muted">
            <Cpu className="w-3.5 h-3.5" />
          </div>
          <div className="text-xs font-semibold text-text-primary dark:text-dark-text mt-0.5">{client.machines.length}</div>
          <div className="text-[10px] text-text-muted">Machines</div>
        </div>
        <div className="text-center">
          <div className="flex items-center justify-center gap-1 text-text-muted">
            <DollarSign className="w-3.5 h-3.5" />
          </div>
          <div className="text-xs font-semibold text-text-primary dark:text-dark-text mt-0.5">{client.totalSpent || 0} TND</div>
          <div className="text-[10px] text-text-muted">Spent</div>
        </div>
        <div className="text-center">
          <div className="flex items-center justify-center gap-1 text-text-muted">
            <Clock className="w-3.5 h-3.5" />
          </div>
          <div className="text-xs font-semibold text-text-primary dark:text-dark-text mt-0.5">{formatDate(client.lastVisit)}</div>
          <div className="text-[10px] text-text-muted">Last Visit</div>
        </div>
      </div>

      {/* Recent Machines */}
      {recentMachines.length > 0 && (
        <div className="space-y-1.5 mb-3">
          {recentMachines.map(m => (
            <div key={m.id} className="flex items-center gap-2 text-xs">
              <span className="font-mono text-brand-teal font-medium">{m.trackingCode}</span>
              <span className="text-text-secondary dark:text-dark-muted capitalize truncate flex-1">{m.brand} {m.model}</span>
              <StatusBadge status={m.status} className="text-[10px] py-0.5 px-2" />
            </div>
          ))}
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center gap-2 pt-2 border-t border-border-light dark:border-dark-border">
        <button
          onClick={e => { e.stopPropagation(); onClick(); }}
          className="flex-1 h-9 text-xs font-medium text-brand-teal hover:bg-teal-light dark:hover:bg-brand-teal/10 rounded-button transition-colors"
        >
          View Profile
        </button>
        <a
          href={`https://wa.me/${client.phone.replace(/\D/g, '')}`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={e => e.stopPropagation()}
          className="w-9 h-9 flex items-center justify-center rounded-button bg-[#25D366]/10 text-[#25D366] hover:bg-[#25D366]/20 transition-colors"
        >
          <MessageCircle className="w-4 h-4" />
        </a>
        <button
          onClick={e => { e.stopPropagation(); onEdit(); }}
          className="w-9 h-9 flex items-center justify-center rounded-button border border-border-light dark:border-dark-border text-text-secondary dark:text-dark-muted hover:bg-[#F5F5F5] dark:hover:bg-dark-border transition-colors"
        >
          <Pencil className="w-4 h-4" />
        </button>
      </div>
    </motion.div>
  );
}

/* ================================================================== */
/*  CLIENT DETAIL DRAWER                                               */
/* ================================================================== */

function ClientDrawer({
  client, allMachines, onClose, onEdit, onDelete,
}: {
  client: Client;
  allMachines: Machine[];
  onClose: () => void;
  onEdit: () => void;
  onDelete: (id: string) => void;
}) {
  const clientMachines = useMemo(() => {
    return allMachines.filter(m => m.clientName === client.name).sort((a, b) => b.dateReceived.getTime() - a.dateReceived.getTime());
  }, [allMachines, client.name]);

  const bgColor = avatarColor(client.name);

  const totalRepairs = clientMachines.length;
  const activeRepairs = clientMachines.filter(m => isActiveStatus(m.status)).length;
  const totalSpent = client.totalSpent || 0;
  const avgRepair = totalRepairs > 0 ? Math.round(totalSpent / totalRepairs) : 0;

  return (
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40"
        onClick={onClose}
      />
      <motion.div
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'tween', duration: 0.3, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] }}
        className="fixed right-0 top-0 bottom-0 w-full sm:w-[480px] bg-white dark:bg-dark-card z-50 shadow-xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="flex-shrink-0 h-14 flex items-center justify-between px-4 border-b border-border-light dark:border-dark-border">
          <h2 className="text-h2 text-text-primary dark:text-dark-text">Client Profile</h2>
          <button onClick={onClose} className="p-2 rounded-button hover:bg-[#F5F5F5] dark:hover:bg-dark-border text-text-secondary transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto scrollbar-thin">
          {/* Client Header */}
          <div className="p-4 flex items-start gap-4">
            <div
              className="w-16 h-16 rounded-full flex items-center justify-center text-xl font-bold text-white flex-shrink-0"
              style={{ backgroundColor: bgColor }}
            >
              {getInitials(client.name)}
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-h2 text-text-primary dark:text-dark-text truncate">{client.name}</h3>
              <a
                href={`https://wa.me/${client.phone.replace(/\D/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-sm text-brand-teal hover:underline"
              >
                <MessageCircle className="w-3.5 h-3.5 text-[#25D366]" />
                {client.phone}
              </a>
              {client.email && (
                <div className="flex items-center gap-1 text-sm text-text-secondary dark:text-dark-muted mt-0.5">
                  <Mail className="w-3.5 h-3.5" />
                  {client.email}
                </div>
              )}
              {client.address && (
                <div className="flex items-center gap-1 text-sm text-text-secondary dark:text-dark-muted mt-0.5">
                  <MapPin className="w-3.5 h-3.5" />
                  {client.address}
                </div>
              )}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="px-4 pb-4 flex gap-2">
            <button onClick={onEdit} className="flex-1 h-10 inline-flex items-center justify-center gap-1.5 border border-border-light dark:border-dark-border rounded-button text-sm font-medium text-text-secondary dark:text-dark-muted hover:bg-[#F5F5F5] dark:hover:bg-dark-border transition-colors">
              <Pencil className="w-4 h-4" /> Edit
            </button>
            <a
              href={`https://wa.me/${client.phone.replace(/\D/g, '')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 h-10 inline-flex items-center justify-center gap-1.5 bg-[#25D366] text-white rounded-button text-sm font-medium hover:opacity-90 transition-opacity"
            >
              <MessageCircle className="w-4 h-4" /> WhatsApp
            </a>
          </div>

          {/* Stats */}
          <div className="px-4 pb-4">
            <div className="grid grid-cols-4 gap-2">
              {[
                { label: 'Total Repairs', value: totalRepairs, icon: Wrench, color: '#48babb' },
                { label: 'Active', value: activeRepairs, icon: Clock, color: '#f97316' },
                { label: 'Total Spent', value: `${totalSpent} TND`, icon: DollarSign, color: '#22c55e' },
                { label: 'Avg Repair', value: `${avgRepair} TND`, icon: Hash, color: '#a855f7' },
              ].map(stat => (
                <div key={stat.label} className="bg-[#F9FAFB] dark:bg-dark-border rounded-card p-2 text-center">
                  <stat.icon className="w-4 h-4 mx-auto mb-1" style={{ color: stat.color }} />
                  <div className="text-sm font-bold text-text-primary dark:text-dark-text">{stat.value}</div>
                  <div className="text-[10px] text-text-muted">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Machine History */}
          <div className="px-4 pb-4">
            <h3 className="text-h3 text-text-primary dark:text-dark-text mb-3">Machine History</h3>
            {clientMachines.length === 0 ? (
              <p className="text-sm text-text-muted text-center py-4">No machines yet</p>
            ) : (
              <div className="space-y-2">
                {clientMachines.map((m, i) => (
                  <motion.div
                    key={m.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.03, duration: 0.2 }}
                    className="bg-[#F9FAFB] dark:bg-dark-border rounded-card p-3 flex items-center gap-3"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-brand-teal">{m.trackingCode}</span>
                        <StatusBadge status={m.status} className="text-[10px] py-0.5 px-2" />
                      </div>
                      <div className="text-xs text-text-secondary dark:text-dark-muted mt-0.5 capitalize">
                        {m.brand} {m.model} — {m.problemDescription.slice(0, 50)}...
                      </div>
                      <div className="text-[10px] text-text-muted mt-0.5">
                        {formatDateFull(m.dateReceived)} — {m.technician}
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-text-muted flex-shrink-0" />
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex-shrink-0 p-3 border-t border-border-light dark:border-dark-border flex gap-2">
          <button onClick={onClose} className="flex-1 h-10 border border-border-light dark:border-dark-border rounded-button text-sm font-medium text-text-secondary dark:text-dark-muted hover:bg-[#F5F5F5] dark:hover:bg-dark-border transition-colors">
            Close
          </button>
          <button onClick={() => onDelete(client.id)} className="h-10 px-3 border border-[#FECACA] text-[#DC2626] rounded-button text-sm hover:bg-[#FEE2E2] transition-colors">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </motion.div>
    </>
  );
}

/* ================================================================== */
/*  ADD/EDIT CLIENT MODAL                                              */
/* ================================================================== */

function ClientModal({ client, onClose, onSave }: {
  client: Client | null;
  onClose: () => void;
  onSave: (c: Client) => void;
}) {
  const [name, setName] = useState(client?.name || '');
  const [phone, setPhone] = useState(client?.phone || '+216 ');
  const [email, setEmail] = useState(client?.email || '');
  const [address, setAddress] = useState(client?.address || '');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const isEdit = !!client;

  const validate = () => {
    const e: Record<string, string> = {};
    if (!name.trim()) e.name = 'Required';
    if (!phone.trim() || phone.length < 8) e.phone = 'Valid phone required';
    if (email && !email.includes('@')) e.email = 'Invalid email';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;
    const newClient: Client = {
      id: client?.id || `c${Date.now()}`,
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim() || undefined,
      address: address.trim() || undefined,
      machines: client?.machines || [],
      totalSpent: client?.totalSpent || 0,
      lastVisit: client?.lastVisit || new Date(),
    };
    onSave(newClient);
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
          className="w-full sm:max-w-[480px] sm:max-h-[85vh] h-full sm:h-auto bg-white dark:bg-dark-card sm:rounded-card shadow-xl flex flex-col overflow-hidden"
        >
        {/* Header */}
        <div className="flex-shrink-0 h-14 flex items-center justify-between px-4 border-b border-border-light dark:border-dark-border">
          <h2 className="text-h2 text-text-primary dark:text-dark-text">{isEdit ? 'Edit Client' : 'Add Client'}</h2>
          <button onClick={onClose} className="p-2 rounded-button hover:bg-[#F5F5F5] dark:hover:bg-dark-border text-text-secondary transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <div className="flex-1 overflow-y-auto scrollbar-thin p-4 space-y-4">
          {/* Name */}
          <div>
            <label className="block text-sm font-medium text-text-primary dark:text-dark-text mb-1">Full Name *</label>
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Client full name"
              className={cn('w-full h-11 px-3 rounded-button border bg-transparent text-sm text-text-primary dark:text-dark-text placeholder:text-text-muted focus:border-brand-teal focus:ring-[3px] focus:ring-brand-teal/15 outline-none transition-all', errors.name ? 'border-[#EF4444]' : 'border-border-light dark:border-dark-border')}
            />
            {errors.name && <span className="text-xs text-[#EF4444] mt-1">{errors.name}</span>}
          </div>

          {/* Phone */}
          <div>
            <label className="block text-sm font-medium text-text-primary dark:text-dark-text mb-1">Phone *</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-text-muted select-none">+216</span>
              <input
                value={phone.replace(/^\+216\s?/, '')}
                onChange={e => setPhone(`+216 ${e.target.value}`)}
                placeholder="XX XXX XXX"
                className={cn('w-full h-11 pl-14 pr-3 rounded-button border bg-transparent text-sm text-text-primary dark:text-dark-text placeholder:text-text-muted focus:border-brand-teal focus:ring-[3px] focus:ring-brand-teal/15 outline-none transition-all', errors.phone ? 'border-[#EF4444]' : 'border-border-light dark:border-dark-border')}
              />
            </div>
            {errors.phone && <span className="text-xs text-[#EF4444] mt-1">{errors.phone}</span>}
          </div>

          {/* Email */}
          <div>
            <label className="block text-sm font-medium text-text-primary dark:text-dark-text mb-1">Email</label>
            <input
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="Optional"
              className={cn('w-full h-11 px-3 rounded-button border bg-transparent text-sm text-text-primary dark:text-dark-text placeholder:text-text-muted focus:border-brand-teal focus:ring-[3px] focus:ring-brand-teal/15 outline-none transition-all', errors.email ? 'border-[#EF4444]' : 'border-border-light dark:border-dark-border')}
            />
            {errors.email && <span className="text-xs text-[#EF4444] mt-1">{errors.email}</span>}
          </div>

          {/* Address */}
          <div>
            <label className="block text-sm font-medium text-text-primary dark:text-dark-text mb-1">Address</label>
            <input
              value={address}
              onChange={e => setAddress(e.target.value)}
              placeholder="Optional"
              className="w-full h-11 px-3 rounded-button border border-border-light dark:border-dark-border bg-transparent text-sm text-text-primary dark:text-dark-text placeholder:text-text-muted focus:border-brand-teal focus:ring-[3px] focus:ring-brand-teal/15 outline-none transition-all"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex-shrink-0 p-4 border-t border-border-light dark:border-dark-border flex gap-3 justify-end">
          <button onClick={onClose} className="h-11 px-5 border border-border-light dark:border-dark-border rounded-button text-sm font-medium text-text-secondary dark:text-dark-muted hover:bg-[#F5F5F5] dark:hover:bg-dark-border transition-colors">
            Cancel
          </button>
          <button onClick={handleSubmit} className="h-11 px-5 bg-brand-teal text-white rounded-button text-sm font-medium hover:opacity-90 active:scale-[0.97] transition-all">
            {isEdit ? 'Save Changes' : 'Add Client'}
          </button>
        </div>
      </motion.div>
      </div>
    </>
  );
}
