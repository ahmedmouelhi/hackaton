import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import CountUp from 'react-countup';
import {
  Activity, Shield, Cpu, Globe, Zap, Radio,
  MessageSquare, Pause, Play, Trash2, X, Power
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface Agent {
  id: string;
  name: string;
  icon: string;
  color: string;
  colorBg: string;
  description: string;
  status: 'active' | 'idle' | 'error';
  queueSize: number;
  messagesToday: number;
  avgResponseTime: number;
  errorRate: number;
  enabled: boolean;
  angle: number;
}

interface LogEntry {
  id: string;
  timestamp: string;
  agent: string;
  agentColor: string;
  eventType: string;
  status: 'success' | 'error' | 'warning' | 'info';
  details: string;
  processingTime: number;
}

interface DataPacket {
  id: string;
  fromAgent: string;
  toAgent: string;
  color: string;
}

/* ------------------------------------------------------------------ */
/*  Constants                                                          */
/* ------------------------------------------------------------------ */

const CENTER_X = 300;
const CENTER_Y = 240;
const RADIUS = 160;

const initialAgents: Agent[] = [
  {
    id: 'orchestrator', name: 'Orchestrator', icon: '/agent-orchestrator.svg', color: '#E2E8F0', colorBg: '#1E293B',
    description: 'Coordonne tous les agents, distribue les taches et gere les flux de travail.',
    status: 'active', queueSize: 0, messagesToday: 1247, avgResponseTime: 0.3, errorRate: 0, enabled: true, angle: 0,
  },
  {
    id: 'router', name: 'Router', icon: '/agent-router.svg', color: '#3B82F6', colorBg: '#1E293B',
    description: 'Route les messages entrants vers le bon agent en fonction de l\'intention detectee.',
    status: 'active', queueSize: 3, messagesToday: 423, avgResponseTime: 0.5, errorRate: 0.1, enabled: true, angle: 60,
  },
  {
    id: 'intake', name: 'Intake', icon: '/agent-intake.svg', color: '#48babb', colorBg: '#1E293B',
    description: 'Gere l\'enregistrement des nouvelles machines et la collecte des informations clients.',
    status: 'active', queueSize: 7, messagesToday: 186, avgResponseTime: 1.2, errorRate: 0.2, enabled: true, angle: 120,
  },
  {
    id: 'tracker', name: 'Tracker', icon: '/agent-tracker.svg', color: '#F59E0B', colorBg: '#1E293B',
    description: 'Suit l\'etat des reparations et repond aux demandes de statut des clients.',
    status: 'active', queueSize: 12, messagesToday: 312, avgResponseTime: 0.8, errorRate: 0.1, enabled: true, angle: 180,
  },
  {
    id: 'notifier', name: 'Notifier', icon: '/agent-notifier.svg', color: '#F43F5E', colorBg: '#1E293B',
    description: 'Envoie les notifications WhatsApp, SMS et emails aux clients.',
    status: 'active', queueSize: 5, messagesToday: 278, avgResponseTime: 0.6, errorRate: 0.3, enabled: true, angle: 240,
  },
  {
    id: 'admin', name: 'Admin', icon: '/agent-admin.svg', color: '#10B981', colorBg: '#1E293B',
    description: 'Gere les utilisateurs, les permissions et la configuration systeme.',
    status: 'active', queueSize: 2, messagesToday: 98, avgResponseTime: 0.4, errorRate: 0, enabled: true, angle: 300,
  },
  {
    id: 'quality', name: 'Quality', icon: '', color: '#A855F7', colorBg: '#1E293B',
    description: 'Surveille la qualite des reponses et detecte les anomalies.',
    status: 'idle', queueSize: 1, messagesToday: 45, avgResponseTime: 1.5, errorRate: 0.5, enabled: true, angle: 0,
  },
];

const AGENT_NAMES_NO_ORCH = ['router', 'intake', 'tracker', 'notifier', 'admin', 'quality'];

const eventTemplates = [
  { type: 'info', details: 'Message recu de WhatsApp Business', agents: ['router'] },
  { type: 'success', details: 'Routage vers agent approprie', agents: ['router'] },
  { type: 'success', details: 'Nouvelle machine enregistree', agents: ['intake'] },
  { type: 'success', details: 'Requete de statut traitee', agents: ['tracker'] },
  { type: 'success', details: 'Notification envoyee au client', agents: ['notifier'] },
  { type: 'info', details: 'Permissions utilisateur mises a jour', agents: ['admin'] },
  { type: 'warning', details: 'Temps de reponse eleve detecte', agents: ['tracker', 'intake'] },
  { type: 'success', details: 'Verification qualite terminee', agents: ['quality'] },
  { type: 'error', details: 'Echec d\'envoi WhatsApp - retry', agents: ['notifier'] },
  { type: 'success', details: 'Diagnostic automatique lance', agents: ['tracker'] },
];

const logStatusColors: Record<string, { bg: string; text: string }> = {
  success: { bg: 'bg-[#DCFCE7]', text: 'text-[#166534]' },
  error: { bg: 'bg-[#FEE2E2]', text: 'text-[#991B1B]' },
  warning: { bg: 'bg-[#FEF9C3]', text: 'text-[#854D0E]' },
  info: { bg: 'bg-[#DBEAFE]', text: 'text-[#1E40AF]' },
};

/* ------------------------------------------------------------------ */
/*  Helper functions                                                   */
/* ------------------------------------------------------------------ */

function angleToPos(angleDeg: number, radius: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return { x: CENTER_X + radius * Math.cos(rad), y: CENTER_Y + radius * Math.sin(rad) };
}

function formatTime(d: Date) {
  return d.toTimeString().slice(0, 8);
}

/* ------------------------------------------------------------------ */
/*  Main Component                                                     */
/* ------------------------------------------------------------------ */

export default function Agents() {
  const [agents, setAgents] = useState<Agent[]>(initialAgents);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [packets, setPackets] = useState<DataPacket[]>([]);
  const [selectedAgent, setSelectedAgent] = useState<string | null>(null);
  const [logPaused, setLogPaused] = useState(false);
  const [logFilter, setLogFilter] = useState('all');
  const [mounted, setMounted] = useState(false);
  const logEndRef = useRef<HTMLDivElement>(null);
  const packetIdRef = useRef(0);
  const logIdRef = useRef(0);

  useEffect(() => { setMounted(true); }, []);

  const orchestrator = agents.find(a => a.id === 'orchestrator')!;
  const surroundingAgents = agents.filter(a => a.id !== 'orchestrator');

  /* ---- Generate random event ---- */
  const generateEvent = useCallback(() => {
    const template = eventTemplates[Math.floor(Math.random() * eventTemplates.length)];
    const agentId = template.agents[Math.floor(Math.random() * template.agents.length)];
    const agent = agents.find(a => a.id === agentId);
    if (!agent || !agent.enabled) return;

    const now = new Date();
    const newLog: LogEntry = {
      id: `log_${++logIdRef.current}`,
      timestamp: formatTime(now),
      agent: agent.name.toUpperCase(),
      agentColor: agent.color,
      eventType: template.type.toUpperCase(),
      status: template.type as LogEntry['status'],
      details: template.details,
      processingTime: Math.round((Math.random() * 1.5 + 0.1) * 10) / 10,
    };

    if (!logPaused) {
      setLogs(prev => [newLog, ...prev].slice(0, 200));
    }

    // Create data packet animation
    if (Math.random() > 0.3) {
      const targetId = AGENT_NAMES_NO_ORCH[Math.floor(Math.random() * AGENT_NAMES_NO_ORCH.length)];
      const targetAgent = agents.find(a => a.id === targetId);
      if (targetAgent && targetAgent.enabled && targetId !== agentId) {
        const pktId = `pkt_${++packetIdRef.current}`;
        setPackets(prev => [...prev, {
          id: pktId,
          fromAgent: agentId,
          toAgent: targetId,
          color: agent.color,
        }]);
        setTimeout(() => {
          setPackets(prev => prev.filter(p => p.id !== pktId));
        }, 2000);
      }
    }

    // Update queue sizes
    setAgents(prev => prev.map(a => {
      if (a.id === agentId && a.enabled) {
        const delta = Math.floor(Math.random() * 3) - 1;
        return { ...a, queueSize: Math.max(0, a.queueSize + delta) };
      }
      return a;
    }));
  }, [agents, logPaused]);

  /* ---- Real-time simulation ---- */
  useEffect(() => {
    const interval = setInterval(() => {
      generateEvent();
    }, 3000 + Math.random() * 2000);
    return () => clearInterval(interval);
  }, [generateEvent]);

  /* ---- Auto-scroll log ---- */
  useEffect(() => {
    if (!logPaused && logEndRef.current) {
      logEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs, logPaused]);

  /* ---- Toggle agent ---- */
  const toggleAgent = (id: string) => {
    if (id === 'orchestrator') {
      toast.error("L'orchestrateur ne peut pas etre desactive");
      return;
    }
    setAgents(prev => prev.map(a =>
      a.id === id ? { ...a, enabled: !a.enabled, status: a.enabled ? 'idle' as const : 'active' as const } : a,
    ));
    toast.success(`Agent ${id} mis a jour`);
  };

  /* ---- Stats ---- */
  const totalMessages = agents.reduce((s, a) => s + a.messagesToday, 0);
  const avgResponse = (agents.reduce((s, a) => s + a.avgResponseTime, 0) / agents.length).toFixed(1);
  const activeAgents = agents.filter(a => a.status === 'active' && a.enabled).length;
  const queueDepth = agents.reduce((s, a) => s + a.queueSize, 0);

  const filteredLogs = useMemo(() => {
    if (logFilter === 'all') return logs;
    return logs.filter(l => l.agent.toLowerCase() === logFilter || l.status === logFilter);
  }, [logs, logFilter]);

  const selectedAgentData = agents.find(a => a.id === selectedAgent);

  /* ---- Position helpers ---- */
  const agentPositions = useMemo(() => {
    const pos: Record<string, { x: number; y: number }> = {};
    pos.orchestrator = { x: CENTER_X, y: CENTER_Y };
    surroundingAgents.forEach(a => {
      pos[a.id] = angleToPos(a.angle, RADIUS);
    });
    return pos;
  }, [surroundingAgents]);

  return (
    <div className="space-y-6">
      {/* ===== HEADER ===== */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
      >
        <div>
          <h1 className="text-h1 text-text-primary dark:text-dark-text">
            Systeme Multi-Agents IA
          </h1>
          <p className="text-body text-text-secondary dark:text-dark-muted mt-1">
            Orchestration et surveillance des agents
          </p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#DCFCE7] dark:bg-[#DCFCE7]/10 border border-[#22c55e]/30">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#22c55e] opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#22c55e]" />
          </span>
          <span className="text-sm font-medium text-[#166534] dark:text-[#22c55e]">Operationnel</span>
        </div>
      </motion.div>

      {/* ===== METRICS ROW ===== */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Messages traites', value: totalMessages, icon: <MessageSquare className="w-5 h-5" />, color: '#48babb', bg: '#E8F6F6', suffix: '' },
          { label: 'Temps moyen', value: Number(avgResponse), icon: <Zap className="w-5 h-5" />, color: '#F59E0B', bg: '#FEF9C3', suffix: 's', decimals: 1 },
          { label: 'Agents actifs', value: activeAgents, icon: <Cpu className="w-5 h-5" />, color: '#10B981', bg: '#DCFCE7', suffix: '/7' },
          { label: 'File d\'attente', value: queueDepth, icon: <Activity className="w-5 h-5" />, color: '#F43F5E', bg: '#FEE2E2', suffix: '' },
        ].map((kpi, i) => (
          <motion.div
            key={kpi.label}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: i * 0.08 }}
            className="bg-white dark:bg-dark-card rounded-card border border-border-light dark:border-dark-border p-4 card-hover"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: kpi.bg, color: kpi.color }}>
                {kpi.icon}
              </div>
              <div>
                <div className="text-[24px] font-bold text-text-primary dark:text-dark-text leading-tight">
                  {mounted ? (
                    <CountUp end={kpi.value} duration={0.8} decimals={kpi.decimals || 0} suffix={kpi.suffix} />
                  ) : `0${kpi.suffix}`}
                </div>
                <div className="text-xs text-text-muted mt-0.5">{kpi.label}</div>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* ===== NETWORK DIAGRAM + DETAIL PANEL ===== */}
      <div className="flex flex-col xl:flex-row gap-6">
        {/* Network Diagram */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.3 }}
          className="flex-1 bg-white dark:bg-dark-card rounded-card border border-border-light dark:border-dark-border overflow-hidden"
        >
          <div className="p-4 border-b border-border-light dark:border-dark-border">
            <h3 className="text-h3 text-text-primary dark:text-dark-text">Reseau d&apos;Agents</h3>
          </div>
          <div className="relative overflow-auto">
            <svg viewBox="0 0 600 480" className="w-full min-h-[400px]" style={{ maxHeight: '520px' }}>
              {/* Background dot grid */}
              <defs>
                <pattern id="dotGrid" width="20" height="20" patternUnits="userSpaceOnUse">
                  <circle cx="10" cy="10" r="0.5" fill="#94A3B8" opacity="0.15" />
                </pattern>
                <filter id="glow">
                  <feGaussianBlur stdDeviation="4" result="coloredBlur" />
                  <feMerge>
                    <feMergeNode in="coloredBlur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
              <rect width="600" height="480" fill="url(#dotGrid)" />

              {/* Connection lines */}
              {surroundingAgents.map((agent) => {
                const start = agentPositions.orchestrator;
                const end = agentPositions[agent.id];
                if (!end) return null;
                return (
                  <g key={`line-${agent.id}`}>
                    <line
                      x1={start.x}
                      y1={start.y}
                      x2={end.x}
                      y2={end.y}
                      stroke={agent.color}
                      strokeWidth={2}
                      strokeOpacity={agent.enabled ? 0.35 : 0.08}
                      strokeDasharray="6 4"
                    >
                      <animate
                        attributeName="stroke-dashoffset"
                        from="0"
                        to="-20"
                        dur="1.5s"
                        repeatCount="indefinite"
                      />
                    </line>
                  </g>
                );
              })}

              {/* Data packets */}
              {packets.map((pkt) => {
                const from = agentPositions[pkt.fromAgent];
                const to = agentPositions[pkt.toAgent] || agentPositions.orchestrator;
                if (!from || !to) return null;
                const agent = agents.find(a => a.id === pkt.fromAgent);
                if (!agent?.enabled) return null;
                return (
                  <circle
                    key={pkt.id}
                    r="4"
                    fill={pkt.color}
                    opacity={0.9}
                  >
                    <animateMotion
                      dur="2s"
                      repeatCount="1"
                      path={`M${from.x},${from.y} L${to.x},${to.y}`}
                    />
                  </circle>
                );
              })}

              {/* Orchestrator node (center hexagon) */}
              <g
                onClick={() => setSelectedAgent('orchestrator')}
                className="cursor-pointer"
              >
                <polygon
                  points={hexPoints(CENTER_X, CENTER_Y, 45)}
                  fill={orchestrator.colorBg}
                  stroke={orchestrator.color}
                  strokeWidth={2}
                  filter={orchestrator.enabled ? 'url(#glow)' : undefined}
                  strokeOpacity={orchestrator.enabled ? 1 : 0.3}
                >
                  <animate
                    attributeName="stroke-opacity"
                    values="1;0.5;1"
                    dur="2s"
                    repeatCount="indefinite"
                  />
                </polygon>
                <image
                  href={orchestrator.icon}
                  x={CENTER_X - 16}
                  y={CENTER_Y - 16}
                  width="32"
                  height="32"
                />
                {/* Status dot */}
                <circle cx={CENTER_X + 30} cy={CENTER_Y - 25} r="5" fill="#22c55e">
                  <animate
                    attributeName="opacity"
                    values="1;0.3;1"
                    dur="2s"
                    repeatCount="indefinite"
                  />
                </circle>
                <text x={CENTER_X} y={CENTER_Y + 65} textAnchor="middle" fill="#111827" fontSize="12" fontWeight="500">
                  {orchestrator.name}
                </text>
                <text x={CENTER_X} y={CENTER_Y + 80} textAnchor="middle" fill="#6B7280" fontSize="10">
                  Queue: {orchestrator.queueSize}
                </text>
              </g>

              {/* Surrounding agent nodes */}
              {surroundingAgents.map((agent, i) => {
                const pos = agentPositions[agent.id];
                if (!pos) return null;
                const radius = agent.id === 'quality' ? 28 : 32;
                return (
                  <motion.g
                    key={agent.id}
                    initial={{ opacity: 0, scale: 0 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.4, delay: 0.1 * (i + 1) }}
                    onClick={() => setSelectedAgent(agent.id)}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={pos.x}
                      cy={pos.y}
                      r={radius}
                      fill={agent.colorBg}
                      stroke={agent.color}
                      strokeWidth={2}
                      strokeOpacity={agent.enabled ? 1 : 0.2}
                    >
                      {agent.enabled && agent.status === 'active' && (
                        <animate
                          attributeName="stroke-opacity"
                          values="1;0.5;1"
                          dur="2s"
                          repeatCount="indefinite"
                        />
                      )}
                    </circle>
                    {agent.icon ? (
                      <image
                        href={agent.icon}
                        x={pos.x - 14}
                        y={pos.y - 14}
                        width="28"
                        height="28"
                        opacity={agent.enabled ? 1 : 0.3}
                      />
                    ) : (
                      <Shield
                        x={pos.x - 12}
                        y={pos.y - 12}
                        width="24"
                        height="24"
                        color={agent.color}
                        opacity={agent.enabled ? 1 : 0.3}
                      />
                    )}
                    {/* Status dot */}
                    <circle
                      cx={pos.x + radius * 0.7}
                      cy={pos.y - radius * 0.7}
                      r="5"
                      fill={agent.enabled && agent.status === 'active' ? '#22c55e' : agent.enabled ? '#F59E0B' : '#EF4444'}
                    >
                      {agent.enabled && (
                        <animate
                          attributeName="opacity"
                          values="1;0.3;1"
                          dur="2s"
                          repeatCount="indefinite"
                        />
                      )}
                    </circle>
                    <text x={pos.x} y={pos.y + radius + 18} textAnchor="middle" fill="#111827" fontSize="11" fontWeight="500">
                      {agent.name}
                    </text>
                    <text x={pos.x} y={pos.y + radius + 30} textAnchor="middle" fill="#6B7280" fontSize="9">
                      Queue: {agent.queueSize}
                    </text>
                  </motion.g>
                );
              })}
            </svg>
          </div>
        </motion.div>

        {/* Agent Detail Panel */}
        <AnimatePresence>
          {selectedAgentData && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.25 }}
              className="xl:w-[340px] flex-shrink-0 space-y-4"
            >
              <div className="bg-white dark:bg-dark-card rounded-card border border-border-light dark:border-dark-border p-5">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-12 h-12 rounded-full flex items-center justify-center"
                      style={{ background: `${selectedAgentData.color}15`, border: `2px solid ${selectedAgentData.color}` }}
                    >
                      {selectedAgentData.icon ? (
                        <img src={selectedAgentData.icon} alt="" className="w-6 h-6" />
                      ) : (
                        <Shield className="w-6 h-6" style={{ color: selectedAgentData.color }} />
                      )}
                    </div>
                    <div>
                      <h3 className="text-h3 text-text-primary dark:text-dark-text">{selectedAgentData.name}</h3>
                      <span className={cn(
                        'inline-flex items-center gap-1 text-xs font-medium',
                        selectedAgentData.status === 'active' ? 'text-[#22c55e]' : selectedAgentData.status === 'idle' ? 'text-[#F59E0B]' : 'text-[#ef4444]',
                      )}>
                        <span className={cn('w-1.5 h-1.5 rounded-full', selectedAgentData.status === 'active' ? 'bg-[#22c55e]' : selectedAgentData.status === 'idle' ? 'bg-[#F59E0B]' : 'bg-[#ef4444]')} />
                        {selectedAgentData.status === 'active' ? 'Actif' : selectedAgentData.status === 'idle' ? 'Inactif' : 'Erreur'}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedAgent(null)}
                    className="p-1 rounded-md hover:bg-brand-gray dark:hover:bg-dark-border text-text-muted transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-sm text-text-secondary dark:text-dark-muted mb-4">
                  {selectedAgentData.description}
                </p>

                <div className="grid grid-cols-2 gap-3 mb-4">
                  <div className="p-3 rounded-lg bg-[#FAFAFA] dark:bg-dark-border/30">
                    <div className="text-xs text-text-muted dark:text-dark-muted">File d&apos;attente</div>
                    <div className="text-lg font-bold text-text-primary dark:text-dark-text">{selectedAgentData.queueSize}</div>
                  </div>
                  <div className="p-3 rounded-lg bg-[#FAFAFA] dark:bg-dark-border/30">
                    <div className="text-xs text-text-muted dark:text-dark-muted">Messages auj.</div>
                    <div className="text-lg font-bold text-text-primary dark:text-dark-text">{selectedAgentData.messagesToday}</div>
                  </div>
                  <div className="p-3 rounded-lg bg-[#FAFAFA] dark:bg-dark-border/30">
                    <div className="text-xs text-text-muted dark:text-dark-muted">Temps moyen</div>
                    <div className="text-lg font-bold text-text-primary dark:text-dark-text">{selectedAgentData.avgResponseTime}s</div>
                  </div>
                  <div className="p-3 rounded-lg bg-[#FAFAFA] dark:bg-dark-border/30">
                    <div className="text-xs text-text-muted dark:text-dark-muted">Taux d&apos;erreur</div>
                    <div className="text-lg font-bold text-text-primary dark:text-dark-text">{selectedAgentData.errorRate}%</div>
                  </div>
                </div>

                {selectedAgentData.id !== 'orchestrator' && (
                  <button
                    onClick={() => toggleAgent(selectedAgentData.id)}
                    className={cn(
                      'w-full flex items-center justify-center gap-2 h-10 rounded-lg text-sm font-medium transition-colors',
                      selectedAgentData.enabled
                        ? 'bg-[#FEE2E2] text-[#DC2626] hover:bg-[#FECACA]'
                        : 'bg-[#DCFCE7] text-[#166534] hover:bg-[#BBF7D0]',
                    )}
                  >
                    <Power className="w-4 h-4" />
                    {selectedAgentData.enabled ? 'Desactiver' : 'Activer'}
                  </button>
                )}
              </div>

              {/* Mini sparkline for selected agent */}
              <div className="bg-white dark:bg-dark-card rounded-card border border-border-light dark:border-dark-border p-4">
                <h4 className="text-sm font-medium text-text-primary dark:text-dark-text mb-3">
                  Activite recente
                </h4>
                <div className="flex items-end gap-1 h-16">
                  {Array.from({ length: 10 }).map((_, i) => {
                    const h = 20 + Math.random() * 80;
                    return (
                      <div
                        key={i}
                        className="flex-1 rounded-t-sm transition-all duration-300"
                        style={{
                          height: `${h}%`,
                          background: selectedAgentData.color,
                          opacity: 0.3 + (h / 100) * 0.7,
                        }}
                      />
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ===== AGENT DETAIL CARDS ===== */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {surroundingAgents.map((agent, i) => (
          <motion.div
            key={agent.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.08 * i }}
            onClick={() => setSelectedAgent(agent.id)}
            className="bg-white dark:bg-dark-card rounded-card border border-border-light dark:border-dark-border p-5 cursor-pointer card-hover"
          >
            <div className="flex items-center gap-3 mb-3">
              <div
                className="w-2 h-10 rounded-full flex-shrink-0"
                style={{ background: agent.color }}
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-semibold text-text-primary dark:text-dark-text">{agent.name}</h4>
                  <span className={cn(
                    'text-[10px] font-medium px-2 py-0.5 rounded-full',
                    agent.status === 'active' ? 'bg-[#DCFCE7] text-[#166534]' : agent.status === 'idle' ? 'bg-[#FEF9C3] text-[#854D0E]' : 'bg-[#FEE2E2] text-[#991B1B]',
                  )}>
                    {agent.status}
                  </span>
                </div>
                <p className="text-xs text-text-muted dark:text-dark-muted truncate">{agent.description}</p>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 mb-3">
              <div className="text-center p-2 rounded-lg bg-[#FAFAFA] dark:bg-dark-border/30">
                <div className="text-sm font-bold text-text-primary dark:text-dark-text">{agent.messagesToday}</div>
                <div className="text-[10px] text-text-muted dark:text-dark-muted">Msgs</div>
              </div>
              <div className="text-center p-2 rounded-lg bg-[#FAFAFA] dark:bg-dark-border/30">
                <div className="text-sm font-bold text-text-primary dark:text-dark-text">{agent.avgResponseTime}s</div>
                <div className="text-[10px] text-text-muted dark:text-dark-muted">Temps</div>
              </div>
              <div className="text-center p-2 rounded-lg bg-[#FAFAFA] dark:bg-dark-border/30">
                <div className="text-sm font-bold text-text-primary dark:text-dark-text">{agent.errorRate}%</div>
                <div className="text-[10px] text-text-muted dark:text-dark-muted">Erreurs</div>
              </div>
            </div>
            {/* Mini queue bar */}
            <div className="flex items-end gap-0.5 h-8">
              {Array.from({ length: 10 }).map((_, j) => {
                const h = 15 + Math.sin(j * 0.8 + i) * 30 + Math.random() * 40;
                return (
                  <div
                    key={j}
                    className="flex-1 rounded-t-sm"
                    style={{ height: `${Math.min(100, Math.max(10, h))}%`, background: agent.color, opacity: 0.4 + j * 0.06 }}
                  />
                );
              })}
            </div>
          </motion.div>
        ))}
      </div>

      {/* ===== HEALTH MONITOR ===== */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.5 }}
        className="bg-white dark:bg-dark-card rounded-card border border-border-light dark:border-dark-border p-5"
      >
        <h3 className="text-h3 text-text-primary dark:text-dark-text mb-4">Sante du Systeme</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <div className="text-xs text-text-muted dark:text-dark-muted mb-1.5">Agents sains</div>
            <div className="flex items-center gap-1.5">
              <div className="flex -space-x-1">
                {agents.map(a => (
                  <div
                    key={a.id}
                    className="w-3 h-3 rounded-full border border-white dark:border-dark-card"
                    style={{
                      background: a.enabled
                        ? a.status === 'active' ? '#22c55e' : '#F59E0B'
                        : '#EF4444',
                    }}
                    title={a.name}
                  />
                ))}
              </div>
              <span className="text-sm font-medium text-text-primary dark:text-dark-text">
                {agents.filter(a => a.enabled && a.status === 'active').length}/{agents.length}
              </span>
            </div>
          </div>
          <div>
            <div className="text-xs text-text-muted dark:text-dark-muted mb-1.5">Uptime systeme</div>
            <div className="text-sm font-bold text-text-primary dark:text-dark-text">99.8%</div>
          </div>
          <div>
            <div className="text-xs text-text-muted dark:text-dark-muted mb-1.5">Memoire</div>
            <div className="w-full h-2 bg-[#E5E7EB] dark:bg-dark-border rounded-full overflow-hidden">
              <div className="h-full bg-[#48babb] rounded-full" style={{ width: '62%' }} />
            </div>
            <div className="text-xs text-text-muted dark:text-dark-muted mt-1">62%</div>
          </div>
          <div>
            <div className="text-xs text-text-muted dark:text-dark-muted mb-1.5">CPU</div>
            <div className="w-full h-2 bg-[#E5E7EB] dark:bg-dark-border rounded-full overflow-hidden">
              <div className="h-full bg-[#F59E0B] rounded-full" style={{ width: '34%' }} />
            </div>
            <div className="text-xs text-text-muted dark:text-dark-muted mt-1">34%</div>
          </div>
          <div className="col-span-2 md:col-span-4">
            <div className="flex items-center gap-2 text-sm">
              <Radio className="w-4 h-4 text-[#22c55e]" />
              <span className="text-text-primary dark:text-dark-text font-medium">WebSocket</span>
              <span className="text-[#22c55e] text-xs font-medium">Connecte</span>
            </div>
          </div>
        </div>
      </motion.div>

      {/* ===== LIVE EVENT LOG ===== */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.6 }}
        className="bg-white dark:bg-dark-card rounded-card border border-border-light dark:border-dark-border overflow-hidden"
      >
        <div className="p-4 border-b border-border-light dark:border-dark-border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-brand-teal" />
            <h3 className="text-h3 text-text-primary dark:text-dark-text">Journal d&apos;Evenements</h3>
            <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#166534]">LIVE</span>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={logFilter}
              onChange={e => setLogFilter(e.target.value)}
              className="h-9 px-3 rounded-lg border border-border-light dark:border-dark-border bg-white dark:bg-dark-card text-xs text-text-primary dark:text-dark-text focus:border-brand-teal outline-none"
            >
              <option value="all">Tous</option>
              <option value="success">Succes</option>
              <option value="error">Erreur</option>
              <option value="warning">Avertissement</option>
              <option value="info">Info</option>
            </select>
            <button
              onClick={() => setLogPaused(!logPaused)}
              className="h-9 px-3 rounded-lg border border-border-light dark:border-dark-border text-text-muted hover:text-text-primary dark:hover:text-dark-text hover:bg-brand-gray dark:hover:bg-dark-border transition-colors"
            >
              {logPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
            </button>
            <button
              onClick={() => setLogs([])}
              className="h-9 px-3 rounded-lg border border-border-light dark:border-dark-border text-text-muted hover:text-[#ef4444] hover:bg-[#FEE2E2] dark:hover:bg-[#FEE2E2]/10 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="h-[300px] overflow-y-auto scrollbar-thin">
          {filteredLogs.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-text-muted">
              <Globe className="w-8 h-8 mb-2 opacity-50" />
              <span className="text-sm">En attente d&apos;evenements...</span>
            </div>
          ) : (
            <div className="divide-y divide-[#F3F4F6] dark:divide-dark-border">
              <AnimatePresence initial={false}>
                {filteredLogs.map((log, i) => (
                  <motion.div
                    key={log.id}
                    initial={i === 0 ? { opacity: 0, y: -10, backgroundColor: 'rgba(72,186,187,0.08)' } : { opacity: 0 }}
                    animate={{ opacity: 1, y: 0, backgroundColor: 'transparent' }}
                    transition={{ duration: 0.2 }}
                    className="px-4 py-2.5 flex items-center gap-3 hover:bg-[#FAFAFA] dark:hover:bg-dark-border/30 transition-colors"
                  >
                    <span className="text-[11px] font-mono text-text-muted dark:text-dark-muted w-[72px] flex-shrink-0">
                      {log.timestamp}
                    </span>
                    <span
                      className="text-[10px] font-bold px-2 py-0.5 rounded flex-shrink-0 w-[70px] text-center"
                      style={{ background: `${log.agentColor}20`, color: log.agentColor }}
                    >
                      {log.agent}
                    </span>
                    <span className={cn(
                      'text-[10px] font-medium px-1.5 py-0.5 rounded flex-shrink-0',
                      logStatusColors[log.status]?.bg,
                      logStatusColors[log.status]?.text,
                    )}>
                      {log.eventType}
                    </span>
                    <span className="text-xs text-text-secondary dark:text-dark-muted flex-1 truncate">
                      {log.details}
                    </span>
                    <span className="text-[11px] text-text-muted dark:text-dark-muted flex-shrink-0">
                      ({log.processingTime}s)
                    </span>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
          <div ref={logEndRef} />
        </div>
      </motion.div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Hexagon helper                                                    */
/* ------------------------------------------------------------------ */

function hexPoints(cx: number, cy: number, r: number): string {
  const points: string[] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i - Math.PI / 6;
    points.push(`${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`);
  }
  return points.join(' ');
}
