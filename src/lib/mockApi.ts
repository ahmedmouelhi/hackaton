import { machines, clients, activities, technicians, weeklyRepairData } from './mockData';
import { saveToStorage, STORAGE_KEYS } from './persistence';
import type { Machine, Client, Activity, DashboardStats, Status, Technician } from '@/types';

function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function persist(): void {
  saveToStorage(STORAGE_KEYS.machines, machines);
  saveToStorage(STORAGE_KEYS.clients, clients);
  saveToStorage(STORAGE_KEYS.activities, activities);
}

export async function getMachines(): Promise<Machine[]> {
  await delay(300);
  return [...machines];
}

export async function getMachineById(id: string): Promise<Machine | null> {
  await delay(200);
  return machines.find(m => m.id === id) || null;
}

export async function addMachine(machine: Machine): Promise<Machine> {
  await delay(400);
  machines.unshift(machine);
  persist();
  return machine;
}

export async function updateMachine(machine: Machine): Promise<Machine | null> {
  await delay(400);
  const idx = machines.findIndex(m => m.id === machine.id);
  if (idx === -1) return null;
  machines[idx] = machine;
  persist();
  return machine;
}

export async function deleteMachine(id: string): Promise<boolean> {
  await delay(300);
  const idx = machines.findIndex(m => m.id === id);
  if (idx === -1) return false;
  machines.splice(idx, 1);
  persist();
  return true;
}

export async function updateMachineStatus(id: string, status: Status): Promise<Machine | null> {
  await delay(400);
  const machine = machines.find(m => m.id === id);
  if (!machine) return null;
  machine.status = status;
  if (status === 'ready' && !machine.dateReady) machine.dateReady = new Date();
  if (status === 'delivered') {
    machine.dateReady = machine.dateReady || new Date();
    machine.dateDelivered = new Date();
  }
  persist();
  return machine;
}

export async function getClients(): Promise<Client[]> {
  await delay(300);
  return [...clients];
}

export async function getClientById(id: string): Promise<Client | null> {
  await delay(200);
  return clients.find(c => c.id === id) || null;
}

export async function addClient(client: Client): Promise<Client> {
  await delay(400);
  clients.unshift(client);
  persist();
  return client;
}

export async function updateClient(client: Client): Promise<Client | null> {
  await delay(400);
  const idx = clients.findIndex(c => c.id === client.id);
  if (idx === -1) return null;
  clients[idx] = client;
  persist();
  return client;
}

export async function deleteClient(id: string): Promise<boolean> {
  await delay(300);
  const idx = clients.findIndex(c => c.id === id);
  if (idx === -1) return false;
  clients.splice(idx, 1);
  persist();
  return true;
}

export async function getActivities(limit = 20): Promise<Activity[]> {
  await delay(250);
  return [...activities].sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime()).slice(0, limit);
}

export async function getDashboardStats(): Promise<DashboardStats> {
  await delay(350);
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const machinesReceived = machines.length;
  const inProgress = machines.filter(m =>
    m.status === 'in_diagnosis' || m.status === 'in_repair' || m.status === 'waiting_parts'
  ).length;
  const readyForDelivery = machines.filter(m => m.status === 'ready').length;
  const urgentAlerts = machines.filter(m => m.status === 'urgent').length;
  const deliveredThisMonth = machines.filter(
    m => m.dateDelivered && m.dateDelivered >= startOfMonth
  ).length;
  const pendingQuotes = machines.filter(
    m => m.quote && m.quote > 0 && !m.quoteApproved
  ).length;
  const callbacksNeeded = machines.filter(
    m => m.quote && m.quote > 0 && !m.quoteApproved &&
    (now.getTime() - (m.dateReceived?.getTime() || 0)) > 72 * 3600 * 1000
  ).length;

  return {
    machinesReceived,
    inProgress,
    readyForDelivery,
    urgentAlerts,
    deliveredThisMonth,
    pendingQuotes,
    callbacksNeeded,
  };
}

export async function searchMachines(query: string): Promise<Machine[]> {
  await delay(300);
  const q = query.toLowerCase().replace(/[-_]/g, ' ');
  return machines.filter(m =>
    m.trackingCode.toLowerCase().includes(q) ||
    m.clientName.toLowerCase().includes(q) ||
    m.brand.toLowerCase().includes(q) ||
    m.model.toLowerCase().includes(q) ||
    m.problemDescription.toLowerCase().includes(q) ||
    m.status.toLowerCase().replace(/[-_]/g, ' ').includes(q)
  );
}

export async function getMachinesByStatus(status: Status): Promise<Machine[]> {
  await delay(250);
  return machines.filter(m => m.status === status);
}

export interface StatisticsData {
  weeklyRepairData: typeof weeklyRepairData;
  totalRevenue: number;
  machinesByType: { type: string; count: number }[];
  statusDistribution: { status: string; count: number }[];
}

export async function getStatistics(): Promise<StatisticsData> {
  await delay(400);
  return {
    weeklyRepairData,
    totalRevenue: machines.reduce((sum, m) => {
      if (m.quote && m.quoteApproved) return sum + m.quote;
      return sum;
    }, 0),
    machinesByType: [
      { type: 'Laptop', count: machines.filter(m => m.deviceType === 'laptop').length },
      { type: 'Desktop', count: machines.filter(m => m.deviceType === 'desktop').length },
      { type: 'Printer', count: machines.filter(m => m.deviceType === 'printer').length },
      { type: 'Console', count: machines.filter(m => m.deviceType === 'console').length },
      { type: 'UPS', count: machines.filter(m => m.deviceType === 'ups').length },
      { type: 'Network', count: machines.filter(m => m.deviceType === 'network').length },
    ],
    statusDistribution: [
      { status: 'Received', count: machines.filter(m => m.status === 'received').length },
      { status: 'In Diagnosis', count: machines.filter(m => m.status === 'in_diagnosis').length },
      { status: 'Waiting Parts', count: machines.filter(m => m.status === 'waiting_parts').length },
      { status: 'In Repair', count: machines.filter(m => m.status === 'in_repair').length },
      { status: 'Ready', count: machines.filter(m => m.status === 'ready').length },
      { status: 'Delivered', count: machines.filter(m => m.status === 'delivered').length },
      { status: 'Urgent', count: machines.filter(m => m.status === 'urgent').length },
    ],
  };
}

export async function getTechnicians(): Promise<Technician[]> {
  await delay(200);
  return [...technicians] as Technician[];
}

export async function addActivity(activity: Omit<Activity, 'id'>): Promise<Activity> {
  await delay(300);
  const newActivity: Activity = {
    ...activity,
    id: `a${Date.now()}`,
  };
  activities.unshift(newActivity);
  persist();
  return newActivity;
}
