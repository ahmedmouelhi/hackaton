import { useState, useEffect, useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';
import CountUp from 'react-countup';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Legend
} from 'recharts';
import {
  Banknote, Wrench, Clock, Star, ChevronUp, ChevronDown,
  Lightbulb, TrendingDown, Laptop, Users, AlertTriangle,
  Download, FileDown, ArrowUpDown
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { machines } from '@/lib/mockData';

/* ------------------------------------------------------------------ */
/*  Mock data helpers                                                 */
/* ------------------------------------------------------------------ */

const MONTHS = ['Jan', 'Fev', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Aou', 'Sep', 'Oct', 'Nov', 'Dec'];

const revenueData = MONTHS.map((m, i) => ({
  month: m,
  revenue: [4200, 3800, 5100, 4600, 5400, 6200, 5800, 6500, 7100, 6800, 7500, 8200][i],
}));

const deviceTypeData = [
  { name: 'Laptop', value: 45, count: 7 },
  { name: 'Desktop', value: 20, count: 3 },
  { name: 'Printer', value: 13, count: 2 },
  { name: 'Console', value: 13, count: 2 },
  { name: 'UPS', value: 7, count: 1 },
];

const monthlyVolumeData = MONTHS.slice(0, 6).map((m, i) => ({
  month: m,
  recu: [12, 15, 18, 14, 20, 22][i],
  livre: [8, 12, 14, 16, 18, 20][i],
}));

const statusData = [
  { status: 'Recu', count: 2, pct: 13 },
  { status: 'En diagnostic', count: 2, pct: 13 },
  { status: 'Attente pieces', count: 2, pct: 13 },
  { status: 'En reparation', count: 3, pct: 20 },
  { status: 'Pret', count: 3, pct: 20 },
  { status: 'Urgent', count: 3, pct: 20 },
];

const technicianPerfData = [
  { name: 'Sami Cherif', count: 6 },
  { name: 'Rami Jlassi', count: 5 },
  { name: 'Leila Bouzid', count: 4 },
];

const weeklyTrendData = [
  { day: 'Lun', repairs: 4 },
  { day: 'Mar', repairs: 3 },
  { day: 'Mer', repairs: 5 },
  { day: 'Jeu', repairs: 2 },
  { day: 'Ven', repairs: 4 },
  { day: 'Sam', repairs: 6 },
  { day: 'Dim', repairs: 2 },
];

const monthlyTableData = MONTHS.slice(0, 6).map((m, i) => ({
  month: m,
  received: [12, 15, 18, 14, 20, 22][i],
  completed: [8, 12, 14, 16, 18, 20][i],
  revenue: [4200, 3800, 5100, 4600, 5400, 6200][i],
  avgTime: [4.2, 3.8, 3.5, 3.2, 2.9, 2.7][i],
  satisfaction: [92, 94, 91, 95, 93, 96][i],
}));

const insights = [
  { icon: TrendingDown, text: 'Le temps moyen de reparation a diminue de 15% ce mois', color: '#22c55e', bg: '#DCFCE7' },
  { icon: Laptop, text: 'Les reparations de PC portable representent 45% du volume', color: '#48babb', bg: '#E8F6F6' },
  { icon: Users, text: '3 clients generent 25% du chiffre d\'affaires', color: '#3b82f6', bg: '#DBEAFE' },
  { icon: AlertTriangle, text: 'Les couts de pieces ont augmente de 8% vs le mois dernier', color: '#f97316', bg: '#FFEDD5' },
];

const DEVICE_COLORS = ['#48babb', '#3b82f6', '#f59e0b', '#f43f5e', '#10b981', '#a855f7'];
const STATUS_COLORS = ['#3b82f6', '#a855f7', '#f97316', '#f97316', '#22c55e', '#ef4444'];

/* ------------------------------------------------------------------ */
/*  Types                                                             */
/* ------------------------------------------------------------------ */

type SortKey = 'month' | 'received' | 'completed' | 'revenue' | 'avgTime' | 'satisfaction';
type SortDir = 'asc' | 'desc';
type DateRange = 'this_month' | 'last_month' | 'this_year';

/* ------------------------------------------------------------------ */
/*  Main Component                                                    */
/* ------------------------------------------------------------------ */

export default function Statistics() {
  const [dateRange, setDateRange] = useState<DateRange>('this_month');
  const [sortKey, setSortKey] = useState<SortKey>('month');
  const [sortDir, setSortDir] = useState<SortDir>('asc');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  const handleSort = useCallback((key: SortKey) => {
    setSortDir(prev => (sortKey === key && prev === 'asc' ? 'desc' : 'asc'));
    setSortKey(key);
  }, [sortKey]);

  const sortedTable = useMemo(() => {
    const sorted = [...monthlyTableData];
    sorted.sort((a, b) => {
      const aVal = a[sortKey];
      const bVal = b[sortKey];
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortDir === 'asc' ? aVal - bVal : bVal - aVal;
      }
      return sortDir === 'asc'
        ? String(aVal).localeCompare(String(bVal))
        : String(bVal).localeCompare(String(aVal));
    });
    return sorted;
  }, [sortKey, sortDir]);

  const exportCSV = useCallback(() => {
    const headers = ['Mois', 'Recus', 'Termines', 'Revenue (TND)', 'Temps Moy (j)', 'Satisfaction (%)'];
    const rows = sortedTable.map(r =>
      [r.month, r.received, r.completed, r.revenue, r.avgTime, r.satisfaction].join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `statistiques_hakatech_${dateRange}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }, [sortedTable, dateRange]);

  const exportPDF = useCallback(() => {
    window.print();
  }, []);

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);
  const startOfYear = new Date(now.getFullYear(), 0, 1);

  const filteredMachines = useMemo(() => {
    switch (dateRange) {
      case 'this_month':
        return machines.filter(m => m.dateReceived >= startOfMonth);
      case 'last_month':
        return machines.filter(m => m.dateReceived >= startOfLastMonth && m.dateReceived <= endOfLastMonth);
      case 'this_year':
        return machines.filter(m => m.dateReceived >= startOfYear);
    }
  }, [dateRange]);

  const { totalRepairs, totalRevenue, avgRepairTime, satisfaction } = useMemo(() => {
    const repairs = filteredMachines.length;
    const revenue = filteredMachines.reduce((sum, m) => (m.quote && m.quoteApproved ? sum + m.quote : sum), 0);
    const avgTime = repairs > 0
      ? filteredMachines.reduce((sum, m) => {
          if (m.dateReady && m.dateReceived) {
            const days = (m.dateReady.getTime() - m.dateReceived.getTime()) / (1000 * 60 * 60 * 24);
            return sum + days;
          }
          return sum + 3.0;
        }, 0) / repairs
      : 0;
    const sat = repairs > 0
      ? Math.min(100, 90 + Math.floor(filteredMachines.filter(m => m.status === 'ready' || m.status === 'delivered').length * (10 / repairs)))
      : 0;
    return { totalRepairs: repairs, totalRevenue: revenue, avgRepairTime: Number(avgTime.toFixed(1)), satisfaction: sat };
  }, [filteredMachines]);

  return (
    <div className="space-y-6">
      {/* ========== HEADER ========== */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div>
          <h1 className="text-h1 text-text-primary dark:text-dark-text">
            Statistiques &amp; Rapports
          </h1>
          <p className="text-body text-text-secondary dark:text-dark-muted mt-1">
            Performance de l&apos;atelier et analyses
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {/* Date range selector */}
          <div className="flex bg-white dark:bg-dark-card rounded-lg border border-border-light dark:border-dark-border p-1 gap-1">
            {([
              { key: 'this_month', label: 'Ce mois' },
              { key: 'last_month', label: 'Mois dernier' },
              { key: 'this_year', label: 'Cette annee' },
            ] as const).map(r => (
              <button
                key={r.key}
                onClick={() => setDateRange(r.key)}
                className={cn(
                  'px-3 py-1.5 text-sm font-medium rounded-md transition-colors',
                  dateRange === r.key
                    ? 'bg-brand-teal text-white'
                    : 'text-text-secondary hover:bg-brand-gray dark:hover:bg-dark-border dark:text-dark-muted',
                )}
              >
                {r.label}
              </button>
            ))}
          </div>
          <button
            onClick={exportPDF}
            className="flex items-center gap-2 px-3 py-2 text-sm font-medium bg-white dark:bg-dark-card border border-border-light dark:border-dark-border rounded-lg text-text-primary dark:text-dark-text hover:bg-brand-gray dark:hover:bg-dark-border transition-colors"
          >
            <FileDown className="w-4 h-4" />
            PDF
          </button>
          <button
            onClick={exportCSV}
            className="flex items-center gap-2 px-3 py-2 text-sm font-medium bg-white dark:bg-dark-card border border-border-light dark:border-dark-border rounded-lg text-text-primary dark:text-dark-text hover:bg-brand-gray dark:hover:bg-dark-border transition-colors"
          >
            <Download className="w-4 h-4" />
            CSV
          </button>
        </div>
      </motion.div>

      {/* ========== KPI ROW ========== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiStat
          icon={<Banknote className="w-5 h-5" />}
          value={totalRevenue}
          label="Revenu Total (TND)"
          trend="+12% vs mois dernier"
          trendUp={true}
          bgColor="bg-[#DCFCE7]"
          iconColor="#22c55e"
          index={0}
          prefix=""
          suffix=" TND"
          mounted={mounted}
        />
        <KpiStat
          icon={<Wrench className="w-5 h-5" />}
          value={totalRepairs}
          label="Total Reparations"
          trend="+5 vs mois dernier"
          trendUp={true}
          bgColor="bg-[#E8F6F6]"
          iconColor="#48babb"
          index={1}
          mounted={mounted}
        />
        <KpiStat
          icon={<Clock className="w-5 h-5" />}
          value={avgRepairTime}
          label="Temps Moyen (jours)"
          trend="-15% vs mois dernier"
          trendUp={true}
          bgColor="bg-[#FFEDD5]"
          iconColor="#f97316"
          index={2}
          decimals={1}
          mounted={mounted}
        />
        <KpiStat
          icon={<Star className="w-5 h-5" />}
          value={satisfaction}
          label="Satisfaction Client (%)"
          trend="+2% vs mois dernier"
          trendUp={true}
          bgColor="bg-[#FEF9C3]"
          iconColor="#eab308"
          index={3}
          suffix="%"
          mounted={mounted}
        />
      </div>

      {/* ========== CHARTS GRID ========== */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Revenue Trend (Area) */}
        <ChartCard title="Revenus Mensuels (TND)" index={0}>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={revenueData}>
              <defs>
                <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#48babb" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#48babb" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
              <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#6B7280' }} />
              <YAxis tick={{ fontSize: 12, fill: '#6B7280' }} />
              <Tooltip
                contentStyle={{
                  background: '#fff',
                  border: '1px solid #E5E7EB',
                  borderRadius: '8px',
                  fontSize: '13px',
                }}
                formatter={(v: number) => [`${v.toLocaleString()} TND`, 'Revenue']}
              />
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="#48babb"
                strokeWidth={2}
                fill="url(#revGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Chart 2: Repairs by Device Type (Donut) */}
        <ChartCard title="Reparations par Type d'Appareil" index={1}>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={deviceTypeData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                dataKey="value"
                nameKey="name"
                strokeWidth={2}
                stroke="#fff"
              >
                {deviceTypeData.map((_, i) => (
                  <Cell key={i} fill={DEVICE_COLORS[i % DEVICE_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  background: '#fff',
                  border: '1px solid #E5E7EB',
                  borderRadius: '8px',
                  fontSize: '13px',
                }}
                formatter={(v: number, n: string, p: { payload?: { count?: number } }) => [
                  `${p?.payload?.count ?? v} appareils (${v}%)`,
                  n,
                ]}
              />
              <Legend
                verticalAlign="bottom"
                iconType="circle"
                iconSize={8}
                wrapperStyle={{ fontSize: '12px' }}
              />
            </PieChart>
          </ResponsiveContainer>
          {/* Center text */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="text-center mt-[-40px]">
              <div className="text-2xl font-bold text-text-primary">{totalRepairs}</div>
              <div className="text-xs text-text-muted">Total</div>
            </div>
          </div>
        </ChartCard>

        {/* Chart 3: Monthly Volume (Bar) */}
        <ChartCard title="Volume Mensuel (Recus vs Livres)" index={2}>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={monthlyVolumeData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
              <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#6B7280' }} />
              <YAxis tick={{ fontSize: 12, fill: '#6B7280' }} />
              <Tooltip
                contentStyle={{
                  background: '#fff',
                  border: '1px solid #E5E7EB',
                  borderRadius: '8px',
                  fontSize: '13px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Bar dataKey="recu" name="Recus" fill="#48babb" radius={[4, 4, 0, 0]} />
              <Bar dataKey="livre" name="Livres" fill="#22c55e" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Chart 4: Status Distribution (Horizontal Bar) */}
        <ChartCard title="Distribution par Statut" index={3}>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={statusData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
              <XAxis type="number" tick={{ fontSize: 12, fill: '#6B7280' }} />
              <YAxis
                dataKey="status"
                type="category"
                tick={{ fontSize: 12, fill: '#6B7280' }}
                width={90}
              />
              <Tooltip
                contentStyle={{
                  background: '#fff',
                  border: '1px solid #E5E7EB',
                  borderRadius: '8px',
                  fontSize: '13px',
                }}
                formatter={(v: number, _n: string, p: { payload?: { pct?: number } }) => [
                  `${v} (${p?.payload?.pct ?? 0}%)`,
                  'Count',
                ]}
              />
              <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                {statusData.map((_, i) => (
                  <Cell key={i} fill={STATUS_COLORS[i % STATUS_COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Chart 5: Technician Performance */}
        <ChartCard title="Performance des Techniciens" index={4}>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={technicianPerfData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#6B7280' }} />
              <YAxis tick={{ fontSize: 12, fill: '#6B7280' }} />
              <Tooltip
                contentStyle={{
                  background: '#fff',
                  border: '1px solid #E5E7EB',
                  borderRadius: '8px',
                  fontSize: '13px',
                }}
              />
              <Bar dataKey="count" name="Reparations" fill="#48babb" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Chart 6: Weekly Trend (Line) */}
        <ChartCard title="Tendance Hebdomadaire" index={5}>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={weeklyTrendData}>
              <defs>
                <linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#48babb" stopOpacity={0.2} />
                  <stop offset="100%" stopColor="#48babb" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
              <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#6B7280' }} />
              <YAxis tick={{ fontSize: 12, fill: '#6B7280' }} />
              <Tooltip
                contentStyle={{
                  background: '#fff',
                  border: '1px solid #E5E7EB',
                  borderRadius: '8px',
                  fontSize: '13px',
                }}
              />
              <Area
                type="monotone"
                dataKey="repairs"
                name="Reparations"
                stroke="#48babb"
                strokeWidth={2}
                fill="url(#trendGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* ========== DATA TABLE + INSIGHTS ========== */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Table */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.5 }}
          className="xl:col-span-2 bg-white dark:bg-dark-card rounded-card border border-border-light dark:border-dark-border overflow-hidden"
        >
          <div className="p-4 border-b border-border-light dark:border-dark-border">
            <h3 className="text-h3 text-text-primary dark:text-dark-text">
              Detail Mensuel
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#F9FAFB] dark:bg-dark-border text-left">
                  {([
                    { key: 'month', label: 'Mois' },
                    { key: 'received', label: 'Recus' },
                    { key: 'completed', label: 'Termines' },
                    { key: 'revenue', label: 'Revenue (TND)' },
                    { key: 'avgTime', label: 'Temps Moy (j)' },
                    { key: 'satisfaction', label: 'Satisfaction (%)' },
                  ] as { key: SortKey; label: string }[]).map(col => (
                    <th
                      key={col.key}
                      onClick={() => handleSort(col.key)}
                      className="px-4 py-3 text-xs font-medium uppercase tracking-wider text-text-muted dark:text-dark-muted cursor-pointer select-none hover:text-text-primary transition-colors"
                    >
                      <div className="flex items-center gap-1">
                        {col.label}
                        <ArrowUpDown className="w-3 h-3" />
                        {sortKey === col.key && (
                          sortDir === 'asc'
                            ? <ChevronUp className="w-3 h-3" />
                            : <ChevronDown className="w-3 h-3" />
                        )}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3F4F6] dark:divide-dark-border">
                {sortedTable.map((row, i) => (
                  <motion.tr
                    key={row.month}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.02 }}
                    className="hover:bg-[#FAFAFA] dark:hover:bg-dark-border/50 transition-colors"
                  >
                    <td className="px-4 py-3 font-medium text-text-primary dark:text-dark-text">{row.month}</td>
                    <td className="px-4 py-3 text-text-secondary dark:text-dark-muted">{row.received}</td>
                    <td className="px-4 py-3 text-text-secondary dark:text-dark-muted">{row.completed}</td>
                    <td className="px-4 py-3 font-medium text-text-primary dark:text-dark-text">
                      {row.revenue.toLocaleString()} TND
                    </td>
                    <td className="px-4 py-3 text-text-secondary dark:text-dark-muted">{row.avgTime}j</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 text-[#22c55e] font-medium">
                        {row.satisfaction}%
                      </span>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>

        {/* AI Insights */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.6 }}
          className="bg-white dark:bg-dark-card rounded-card border border-border-light dark:border-dark-border p-4 space-y-4"
        >
          <div className="flex items-center gap-2 mb-2">
            <Lightbulb className="w-5 h-5 text-[#eab308]" />
            <h3 className="text-h3 text-text-primary dark:text-dark-text">
              Insights IA
            </h3>
          </div>
          {insights.map((insight, i) => {
            const Icon = insight.icon;
            return (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: 0.1 * i }}
                className="flex items-start gap-3 p-3 rounded-lg bg-[#FAFAFA] dark:bg-dark-border/30"
              >
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5"
                  style={{ background: insight.bg, color: insight.color }}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <p className="text-sm text-text-secondary dark:text-dark-muted leading-relaxed">
                  {insight.text}
                </p>
              </motion.div>
            );
          })}
        </motion.div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Sub-components                                                    */
/* ------------------------------------------------------------------ */

function KpiStat({
  icon,
  value,
  label,
  trend,
  trendUp,
  bgColor,
  iconColor,
  index,
  prefix = '',
  suffix = '',
  decimals = 0,
  mounted,
}: {
  icon: React.ReactNode;
  value: number;
  label: string;
  trend?: string;
  trendUp?: boolean;
  bgColor: string;
  iconColor: string;
  index: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  mounted: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.3,
        delay: index * 0.08,
        ease: [0.16, 1, 0.3, 1] as [number, number, number, number],
      }}
      className="bg-white dark:bg-dark-card rounded-card border border-border-light dark:border-dark-border p-4 card-hover"
    >
      <div className="flex items-start gap-3">
        <div
          className={cn('w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0', bgColor)}
          style={{ color: iconColor }}
        >
          {icon}
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-[28px] font-bold text-text-primary dark:text-dark-text leading-tight">
            {mounted ? (
              <CountUp end={value} duration={0.8} decimals={decimals} separator="" prefix={prefix} suffix={suffix} />
            ) : (
              `${prefix}0${suffix}`
            )}
          </div>
          <div className="text-small text-text-muted mt-0.5">{label}</div>
          {trend && (
            <div className={cn('text-xs mt-1 font-medium', trendUp ? 'text-[#22c55e]' : 'text-[#ef4444]')}>
              {trend}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

function ChartCard({
  title,
  children,
  index = 0,
}: {
  title: string;
  children: React.ReactNode;
  index?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.3,
        delay: 0.15 + index * 0.05,
        ease: [0.16, 1, 0.3, 1] as [number, number, number, number],
      }}
      className="bg-white dark:bg-dark-card rounded-card border border-border-light dark:border-dark-border p-4 sm:p-6 relative"
    >
      <h3 className="text-h3 text-text-primary dark:text-dark-text mb-4">{title}</h3>
      {children}
    </motion.div>
  );
}
