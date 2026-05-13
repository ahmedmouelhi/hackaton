export type Status = 'received' | 'in_diagnosis' | 'waiting_parts' | 'in_repair' | 'ready' | 'delivered' | 'urgent';

export interface Note {
  id: string;
  text: string;
  createdAt: Date;
  author: string;
}

export interface Part {
  id: string;
  name: string;
  cost: number;
  quantity: number;
}

export interface Machine {
  id: string;
  trackingCode: string;
  clientName: string;
  phone: string;
  deviceType: 'laptop' | 'desktop' | 'printer' | 'console' | 'ups' | 'network';
  brand: string;
  model: string;
  serialNumber?: string;
  problemDescription: string;
  status: Status;
  technician: string;
  dateReceived: Date;
  dateReady?: Date;
  dateDelivered?: Date;
  diagnosis?: string;
  quote?: number;
  quoteApproved?: boolean;
  notes: Note[];
  partsUsed: Part[];
}

export interface Client {
  id: string;
  name: string;
  phone: string;
  email?: string;
  address?: string;
  machines: Machine[];
  totalSpent: number;
  lastVisit: Date;
}

export type ActivityType = 'status_change' | 'diagnosis' | 'quote' | 'delivery' | 'callback' | 'note';

export interface Activity {
  id: string;
  type: ActivityType;
  machineId: string;
  machineTrackingCode: string;
  clientName: string;
  description: string;
  performedBy: string;
  timestamp: Date;
}

export interface DashboardStats {
  machinesReceived: number;
  inProgress: number;
  readyForDelivery: number;
  urgentAlerts: number;
  deliveredThisMonth: number;
  pendingQuotes: number;
  callbacksNeeded: number;
}

export interface Technician {
  id: string;
  name: string;
  role: string;
  activeRepairs: number;
}

export interface KPIData {
  label: string;
  value: number;
  icon: import('react').ReactNode;

  trend?: string;
  trendUp?: boolean;
  color: string;
  bgColor: string;
}
