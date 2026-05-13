import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import {
  Package, Wrench, CheckCircle, AlertTriangle,
  ArrowUp, Plus, FileText, Send, Settings,
  Phone, MessageCircle, X, Check, Pencil,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
} from 'recharts';
import { formatDistanceToNow } from 'date-fns';
import { getDashboardStats, getActivities, getMachines } from '@/lib/mockApi';
import { addActivity } from '@/lib/mockApi';
import KpiCard from '@/components/KpiCard';
import type { DashboardStats, Activity, Machine } from '@/types';

const activityIcons: Record<string, { icon: typeof Package; color: string }> = {
  status_change: { icon: ArrowUp, color: '#48babb' },
  diagnosis: { icon: Wrench, color: '#a855f7' },
  quote: { icon: CheckCircle, color: '#22c55e' },
  delivery: { icon: Package, color: '#3b82f6' },
  callback: { icon: Phone, color: '#f97316' },
  note: { icon: FileText, color: '#9CA3AF' },
};

const cardVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: i * 0.05,
      duration: 0.3,
      ease: [0.16, 1, 0.3, 1] as [number, number, number, number],
    },
  }),
};

export default function Dashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats>({
    machinesReceived: 0, inProgress: 0, readyForDelivery: 0, urgentAlerts: 0,
    deliveredThisMonth: 0, pendingQuotes: 0, callbacksNeeded: 0,
  });
  const [activities, setActivities] = useState<Activity[]>([]);
  const [pendingMachines, setPendingMachines] = useState<Machine[]>([]);
  const [urgentMachines, setUrgentMachines] = useState<Machine[]>([]);
  const [callbackMachines, setCallbackMachines] = useState<Machine[]>([]);
  const [weeklyData, setWeeklyData] = useState<{ day: string; completed: number }[]>([]);
  const [showUrgentBanner, setShowUrgentBanner] = useState(true);
  const [loading, setLoading] = useState(true);
  const [broadcastOpen, setBroadcastOpen] = useState(false);
  const [broadcastMsg, setBroadcastMsg] = useState('');
  const [editingQuoteMachine, setEditingQuoteMachine] = useState<Machine | null>(null);
  const [editQuoteValue, setEditQuoteValue] = useState('');

  const loadData = useCallback(async () => {
    const [s, a, m] = await Promise.all([
      getDashboardStats(),
      getActivities(8),
      getMachines(),
    ]);
    setStats(s);
    setActivities(a);

    const pending = m.filter(machine => machine.quote && machine.quote > 0 && !machine.quoteApproved);
    setPendingMachines(pending);

    const urgent = m.filter(machine => machine.status === 'urgent');
    setUrgentMachines(urgent);

    const now = new Date();
    const callbacks = m.filter(machine => {
      if (!machine.quote || machine.quoteApproved) return false;
      const diff = now.getTime() - machine.dateReceived.getTime();
      return diff > 72 * 3600 * 1000;
    });
    setCallbackMachines(callbacks);

    const { weeklyRepairData } = await import('@/lib/mockData');
    setWeeklyData(weeklyRepairData);

    setLoading(false);
  }, []);

  const handleApproveQuote = (machine: Machine) => {
    setPendingMachines(prev => prev.filter(m => m.id !== machine.id));
    toast.success(`Quote approved for ${machine.clientName}`);
  };

  const handleRejectQuote = (machine: Machine) => {
    setPendingMachines(prev => prev.filter(m => m.id !== machine.id));
    toast.error(`Quote rejected for ${machine.clientName}`);
  };

  const handleEditQuote = (machine: Machine) => {
    setEditingQuoteMachine(machine);
    setEditQuoteValue(String(machine.quote || ''));
  };

  const handleSaveQuoteEdit = () => {
    if (!editingQuoteMachine) return;
    const val = parseFloat(editQuoteValue);
    if (isNaN(val) || val <= 0) {
      toast.error('Invalid quote amount');
      return;
    }
    setPendingMachines(prev => prev.map(m => m.id === editingQuoteMachine.id ? { ...m, quote: val } : m));
    toast.success('Quote updated');
    setEditingQuoteMachine(null);
  };

  const handleSendBroadcast = () => {
    if (!broadcastMsg.trim()) {
      toast.error('Please enter a message');
      return;
    }
    toast.success(`Broadcast sent to ${callbackMachines.length} clients!`);
    setBroadcastMsg('');
    setBroadcastOpen(false);
  };

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Simulated real-time activity updates
  useEffect(() => {
    const interval = setInterval(async () => {
      const { machines: mockMachines, technicians: mockTechs } = await import('@/lib/mockData');
      const statuses = ['received', 'in_diagnosis', 'in_repair', 'ready'] as const;
      const randomMachine = mockMachines[Math.floor(Math.random() * mockMachines.length)];
      const randomTech = mockTechs[Math.floor(Math.random() * mockTechs.length)];
      const randomStatus = statuses[Math.floor(Math.random() * statuses.length)];

      const newActivity = {
        type: 'status_change' as const,
        machineId: randomMachine.id,
        machineTrackingCode: randomMachine.trackingCode,
        clientName: randomMachine.clientName,
        description: `Changed status of #${randomMachine.trackingCode} to '${randomStatus.replace('_', ' ')}'`,
        performedBy: randomTech.name,
        timestamp: new Date(),
      };

      await addActivity(newActivity);
      const fresh = await getActivities(8);
      setActivities(fresh);
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map(i => (
            <div key={i} className="h-28 rounded-card skeleton-shimmer" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <div className="lg:col-span-3 h-96 rounded-card skeleton-shimmer" />
          <div className="lg:col-span-2 h-96 rounded-card skeleton-shimmer" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          icon={<Package className="w-5 h-5" />}
          value={stats.machinesReceived}
          label="Machines Received"
          trend="+12% this week"
          trendUp={true}
          bgColor="bg-[#DBEAFE]"
          iconColor="#3B82F6"
          index={0}
        />
        <KpiCard
          icon={<Wrench className="w-5 h-5" />}
          value={stats.inProgress}
          label="In Progress"
          trend="+3 today"
          trendUp={true}
          bgColor="bg-[#FFEDD5]"
          iconColor="#F97316"
          index={1}
        />
        <KpiCard
          icon={<CheckCircle className="w-5 h-5" />}
          value={stats.readyForDelivery}
          label="Ready"
          trend="2 delivered today"
          trendUp={true}
          bgColor="bg-[#DCFCE7]"
          iconColor="#22C55E"
          index={2}
        />
        <KpiCard
          icon={<AlertTriangle className="w-5 h-5" />}
          value={stats.urgentAlerts}
          label="Urgent Alerts"
          trend="Needs attention"
          trendUp={false}
          bgColor="bg-[#FEE2E2]"
          iconColor="#EF4444"
          index={3}
        />
      </div>

      {/* Urgent Banner */}
      <AnimatePresence>
        {showUrgentBanner && urgentMachines.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
            className="bg-[#FEE2E2] dark:bg-red-900/20 border-l-4 border-[#EF4444] rounded-r-card p-4 flex items-center gap-3"
          >
            <AlertTriangle className="w-5 h-5 text-[#EF4444] flex-shrink-0" />
            <div className="flex-1">
              <p className="text-sm font-medium text-[#991B1B] dark:text-red-300">
                {urgentMachines.length} machine{urgentMachines.length > 1 ? 's are' : ' is'} URGENT — waiting for parts or client approval
              </p>
            </div>
            <a href="#/machines" className="text-sm font-medium text-[#EF4444] hover:underline">
              View Urgent &rarr;
            </a>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); setShowUrgentBanner(false); }}
              className="p-1 hover:bg-red-100 dark:hover:bg-red-900/30 rounded"
            >
              <X className="w-4 h-4 text-[#EF4444]" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main content grid */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Left column (60%) */}
        <div className="lg:col-span-3 space-y-6">
          {/* Pending Quotes */}
          {pendingMachines.length > 0 && (
            <motion.div
              variants={cardVariants}
              initial="hidden"
              animate="visible"
              custom={4}
              className="bg-white dark:bg-dark-card rounded-card border border-border-light dark:border-dark-border p-space-5 card-hover"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <h2 className="text-h3 text-text-primary dark:text-dark-text">Pending Quotes</h2>
                  <span className="px-2 py-0.5 bg-brand-teal text-white text-micro rounded-pill font-medium">
                    {pendingMachines.length}
                  </span>
                </div>
                <button onClick={() => navigate('/machines')} className="text-sm text-brand-teal hover:underline">
                  View all &rarr;
                </button>
              </div>
              <div className="divide-y divide-border-light dark:divide-dark-border">
                {pendingMachines.slice(0, 5).map((machine, i) => (
                  <motion.div
                    key={machine.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.05, duration: 0.25 }}
                    className="flex items-center gap-3 py-3 hover:bg-[#FAFAFA] dark:hover:bg-dark-border/30 px-2 -mx-2 rounded transition-colors"
                  >
                    <div className="w-9 h-9 rounded-full bg-brand-teal/10 dark:bg-brand-teal/20 flex items-center justify-center text-brand-teal text-sm font-semibold flex-shrink-0">
                      {machine.clientName.split(' ').map(n => n[0]).join('').slice(0, 2)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-text-primary dark:text-dark-text truncate">
                        {machine.clientName}
                      </p>
                      <p className="text-xs text-text-muted dark:text-dark-muted">
                        {machine.brand} {machine.model}
                      </p>
                    </div>
                    <span className="text-sm font-semibold text-text-primary dark:text-dark-text">
                      {machine.quote} TND
                    </span>
                    <div className="flex items-center gap-1">
                      <button onClick={() => handleApproveQuote(machine)} className="w-7 h-7 flex items-center justify-center rounded hover:bg-green-100 dark:hover:bg-green-900/30 text-[#22c55e]">
                        <Check className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleRejectQuote(machine)} className="w-7 h-7 flex items-center justify-center rounded hover:bg-red-100 dark:hover:bg-red-900/30 text-[#ef4444]">
                        <X className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleEditQuote(machine)} className="w-7 h-7 flex items-center justify-center rounded hover:bg-brand-gray dark:hover:bg-dark-border text-text-muted dark:text-dark-muted">
                        <Pencil className="w-4 h-4" />
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}

          {/* Activity Feed */}
          <motion.div
            variants={cardVariants}
            initial="hidden"
            animate="visible"
            custom={5}
            className="bg-white dark:bg-dark-card rounded-card border border-border-light dark:border-dark-border p-space-5 card-hover"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-h3 text-text-primary dark:text-dark-text">Recent Activity</h2>
              <button onClick={() => navigate('/machines')} className="text-sm text-brand-teal hover:underline">
                View all
              </button>
            </div>
            <div className="relative space-y-0 max-h-[400px] overflow-y-auto scrollbar-thin pr-1">
              {/* Timeline line */}
              <div className="absolute left-[11px] top-2 bottom-2 w-[2px] bg-border-light dark:bg-dark-border" />
              {activities.map((activity, i) => {
                const config = activityIcons[activity.type] || activityIcons.note;
                return (
                  <motion.div
                    key={activity.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.04, duration: 0.25 }}
                    className="relative flex items-start gap-3 py-2.5"
                  >
                    <div
                      className="relative z-10 w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0"
                      style={{ backgroundColor: config.color + '20' }}
                    >
                      <div
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: config.color }}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-text-primary dark:text-dark-text">
                        <span className="font-medium">{activity.performedBy}</span>{' '}
                        <span className="text-text-secondary dark:text-dark-muted">
                          {activity.description}
                        </span>
                      </p>
                      <p className="text-micro text-text-muted dark:text-dark-muted mt-0.5">
                        {formatDistanceToNow(new Date(activity.timestamp), { addSuffix: true })}
                      </p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        </div>

        {/* Right column (40%) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Call Back List */}
          {callbackMachines.length > 0 && (
            <motion.div
              variants={cardVariants}
              initial="hidden"
              animate="visible"
              custom={4}
              className="bg-white dark:bg-dark-card rounded-card border border-border-light dark:border-dark-border p-space-5 card-hover"
            >
              <div className="flex items-center gap-2 mb-4">
                <h2 className="text-h3 text-text-primary dark:text-dark-text">Call Back List</h2>
                <span className="px-2 py-0.5 bg-brand-teal text-white text-micro rounded-pill font-medium">
                  {callbackMachines.length}
                </span>
              </div>
              <div className="space-y-1">
                {callbackMachines.map(machine => {
                  const isUrgent = machine.status === 'urgent';
                  return (
                    <div
                      key={machine.id}
                      className={`flex items-center gap-3 py-2.5 px-3 rounded-lg ${
                        isUrgent ? 'border-l-[3px] border-l-[#ef4444]' : ''
                      } hover:bg-[#FAFAFA] dark:hover:bg-dark-border/30 transition-colors`}
                    >
                      <div className="w-9 h-9 rounded-full bg-brand-teal/10 dark:bg-brand-teal/20 flex items-center justify-center text-brand-teal text-sm font-semibold flex-shrink-0">
                        {machine.clientName.split(' ').map(n => n[0]).join('').slice(0, 2)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-text-primary dark:text-dark-text truncate">
                          {machine.clientName}
                        </p>
                        <p className="text-xs text-text-muted dark:text-dark-muted">
                          {machine.phone}
                        </p>
                      </div>
                      <a
                        href={`https://wa.me/${machine.phone.replace(/\s/g, '')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-8 h-8 flex items-center justify-center rounded-full bg-[#25D366]/10 text-[#25D366] hover:bg-[#25D366]/20 transition-colors"
                      >
                        <MessageCircle className="w-4 h-4" />
                      </a>
                      <a
                        href={`tel:${machine.phone.replace(/\s/g, '')}`}
                        onClick={() => toast.info(`Calling ${machine.phone}...`)}
                        className="w-8 h-8 flex items-center justify-center rounded-full bg-teal-light dark:bg-brand-teal/20 text-brand-teal hover:bg-brand-teal/20 transition-colors"
                      >
                        <Phone className="w-4 h-4" />
                      </a>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* Quick Actions */}
          <motion.div
            variants={cardVariants}
            initial="hidden"
            animate="visible"
            custom={5}
            className="bg-white dark:bg-dark-card rounded-card border border-border-light dark:border-dark-border p-space-5 card-hover"
          >
            <h2 className="text-h3 text-text-primary dark:text-dark-text mb-4">Quick Actions</h2>
            <div className="grid grid-cols-2 gap-3">
              <button onClick={() => navigate('/machines')} className="flex items-center justify-center gap-2 h-12 rounded-button bg-brand-teal text-white font-medium text-sm hover:brightness-95 active:scale-[0.97] transition-all">
                <Plus className="w-4 h-4" />
                New Machine
              </button>
              <button onClick={() => window.print()} className="flex items-center justify-center gap-2 h-12 rounded-button border border-border-light dark:border-dark-border text-text-primary dark:text-dark-text font-medium text-sm hover:bg-brand-gray dark:hover:bg-dark-border transition-colors">
                <FileText className="w-4 h-4" />
                Generate Report
              </button>
              <button onClick={() => setBroadcastOpen(true)} className="flex items-center justify-center gap-2 h-12 rounded-button border border-border-light dark:border-dark-border text-text-primary dark:text-dark-text font-medium text-sm hover:bg-brand-gray dark:hover:bg-dark-border transition-colors">
                <Send className="w-4 h-4" />
                Send Broadcast
              </button>
              <button
                onClick={() => navigate('/settings')}
                className="flex items-center justify-center gap-2 h-12 rounded-button border border-border-light dark:border-dark-border text-text-primary dark:text-dark-text font-medium text-sm hover:bg-brand-gray dark:hover:bg-dark-border transition-colors"
              >
                <Settings className="w-4 h-4" />
                Settings
              </button>
            </div>
          </motion.div>

          {/* Weekly Repair Chart */}
          <motion.div
            variants={cardVariants}
            initial="hidden"
            animate="visible"
            custom={6}
            className="bg-white dark:bg-dark-card rounded-card border border-border-light dark:border-dark-border p-space-5 card-hover"
          >
            <h2 className="text-h3 text-text-primary dark:text-dark-text mb-4">This Week&apos;s Repairs</h2>
            <div className="h-40">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyData} barSize={20}>
                  <XAxis
                    dataKey="day"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 12, fill: '#9CA3AF' }}
                  />
                  <YAxis hide />
                  <Tooltip
                    cursor={{ fill: 'transparent' }}
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #E5E7EB',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="completed" radius={[4, 4, 0, 0]}>
                    {weeklyData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill="#48babb" />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Broadcast Modal */}
      <AnimatePresence>
        {broadcastOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
            onClick={() => setBroadcastOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="bg-white dark:bg-dark-card rounded-card border border-border-light dark:border-dark-border p-6 w-full max-w-md"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-h3 text-text-primary dark:text-dark-text">Send Broadcast</h3>
                <button onClick={() => setBroadcastOpen(false)} className="p-1 rounded-md hover:bg-brand-gray dark:hover:bg-dark-border text-text-muted transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <textarea
                value={broadcastMsg}
                onChange={e => setBroadcastMsg(e.target.value)}
                rows={4}
                placeholder="Type your broadcast message..."
                className="w-full rounded-button border border-border-light dark:border-dark-border bg-transparent p-3 text-sm text-text-primary dark:text-dark-text placeholder:text-text-muted focus:border-brand-teal focus:ring-[3px] focus:ring-brand-teal/15 outline-none resize-none transition-all"
              />
              <div className="flex justify-end gap-3 mt-4">
                <button onClick={() => setBroadcastOpen(false)} className="h-10 px-4 border border-border-light dark:border-dark-border rounded-button text-sm font-medium text-text-secondary dark:text-dark-muted hover:bg-brand-gray dark:hover:bg-dark-border transition-colors">
                  Cancel
                </button>
                <button onClick={handleSendBroadcast} className="h-10 px-5 bg-brand-teal text-white rounded-button text-sm font-medium hover:opacity-90 transition-opacity">
                  Send
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Edit Quote Modal */}
      <AnimatePresence>
        {editingQuoteMachine && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
            onClick={() => setEditingQuoteMachine(null)}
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
                <h3 className="text-h3 text-text-primary dark:text-dark-text">Edit Quote</h3>
                <button onClick={() => setEditingQuoteMachine(null)} className="p-1 rounded-md hover:bg-brand-gray dark:hover:bg-dark-border text-text-muted transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className="text-sm text-text-muted mb-3">{editingQuoteMachine.clientName} — {editingQuoteMachine.brand} {editingQuoteMachine.model}</p>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  value={editQuoteValue}
                  onChange={e => setEditQuoteValue(e.target.value)}
                  className="flex-1 h-11 px-3 rounded-button border border-border-light dark:border-dark-border bg-transparent text-sm text-text-primary dark:text-dark-text focus:border-brand-teal outline-none transition-all"
                  autoFocus
                />
                <span className="text-sm text-text-muted">TND</span>
              </div>
              <div className="flex justify-end gap-3 mt-4">
                <button onClick={() => setEditingQuoteMachine(null)} className="h-10 px-4 border border-border-light dark:border-dark-border rounded-button text-sm font-medium text-text-secondary dark:text-dark-muted hover:bg-brand-gray dark:hover:bg-dark-border transition-colors">
                  Cancel
                </button>
                <button onClick={handleSaveQuoteEdit} className="h-10 px-5 bg-brand-teal text-white rounded-button text-sm font-medium hover:opacity-90 transition-opacity">
                  Save
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
