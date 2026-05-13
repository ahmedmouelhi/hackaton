import type { Machine, Client, Activity } from '@/types';
import { loadFromStorage, STORAGE_KEYS } from './persistence';

const now = new Date();

function dateDaysAgo(days: number): Date {
  const d = new Date(now);
  d.setDate(d.getDate() - days);
  return d;
}

function dateHoursAgo(hours: number): Date {
  const d = new Date(now);
  d.setHours(d.getHours() - hours);
  return d;
}

const defaultMachines: Machine[] = [
  { id: '1', trackingCode: 'HT-00001', clientName: 'Ahmed Ben Ali', phone: '+216 98 123 456', deviceType: 'laptop', brand: 'HP', model: 'Pavilion 15', serialNumber: 'SN123456', problemDescription: 'Ecran noir au demarrage, probablement carte graphique defectueuse', status: 'ready', technician: 'Sami Cherif', dateReceived: dateDaysAgo(5), dateReady: dateDaysAgo(1), diagnosis: 'Carte graphique NVIDIA GTX 1650 defectueuse', quote: 180, quoteApproved: true, notes: [{ id: 'n1', text: 'Client approuve le devis', createdAt: dateDaysAgo(4), author: 'Sami Cherif' }], partsUsed: [{ id: 'p1', name: 'Carte graphique NVIDIA GTX 1650', cost: 140, quantity: 1 }] },
  { id: '2', trackingCode: 'HT-00002', clientName: 'Fatma Trabelsi', phone: '+216 98 234 567', deviceType: 'desktop', brand: 'Dell', model: 'OptiPlex 3080', serialNumber: 'SN234567', problemDescription: 'Lenteur extreme, disque dur probablement endommage', status: 'in_repair', technician: 'Rami Jlassi', dateReceived: dateDaysAgo(4), diagnosis: 'Disque dur HDD 1TB avec secteurs defectueux', quote: 120, quoteApproved: true, notes: [{ id: 'n2', text: 'Remplacement SSD en cours', createdAt: dateDaysAgo(2), author: 'Rami Jlassi' }], partsUsed: [{ id: 'p2', name: 'SSD Samsung 500GB', cost: 85, quantity: 1 }] },
  { id: '3', trackingCode: 'HT-00003', clientName: 'Karim Jlassi', phone: '+216 92 987 654', deviceType: 'laptop', brand: 'Lenovo', model: 'ThinkPad T480', serialNumber: 'SN345678', problemDescription: 'Clavier non fonctionnel apres renversement de liquide', status: 'urgent', technician: 'Sami Cherif', dateReceived: dateDaysAgo(7), diagnosis: 'Clavier et trackpad endommages par liquide', quote: 90, quoteApproved: false, notes: [{ id: 'n3', text: 'En attente approbation devis depuis 72h', createdAt: dateDaysAgo(4), author: 'Sami Cherif' }], partsUsed: [] },
  { id: '4', trackingCode: 'HT-00004', clientName: 'Mariem Gharbi', phone: '+216 95 345 678', deviceType: 'printer', brand: 'Canon', model: 'PIXMA G3411', serialNumber: 'SN456789', problemDescription: 'Bourrage papier recurrent et tete dimpression seche', status: 'in_diagnosis', technician: 'Leila Bouzid', dateReceived: dateDaysAgo(2), diagnosis: '', quote: 0, quoteApproved: false, notes: [], partsUsed: [] },
  { id: '5', trackingCode: 'HT-00005', clientName: 'Mohamed Salah', phone: '+216 97 456 789', deviceType: 'console', brand: 'Sony', model: 'PlayStation 5', serialNumber: 'SN567890', problemDescription: 'Surchauffe et extinction automatique apres 30min', status: 'waiting_parts', technician: 'Rami Jlassi', dateReceived: dateDaysAgo(6), diagnosis: 'Pate thermique seche et ventilateur bruyant', quote: 70, quoteApproved: true, notes: [{ id: 'n4', text: 'Commande pate thermique MX-4 en cours', createdAt: dateDaysAgo(5), author: 'Rami Jlassi' }], partsUsed: [{ id: 'p4', name: 'Pate thermique Arctic MX-4', cost: 25, quantity: 1 }] },
  { id: '6', trackingCode: 'HT-00006', clientName: 'Nadia Khelifi', phone: '+216 93 567 890', deviceType: 'laptop', brand: 'Asus', model: 'VivoBook X515', serialNumber: 'SN678901', problemDescription: 'Ecran tactile ne repond plus', status: 'ready', technician: 'Sami Cherif', dateReceived: dateDaysAgo(8), dateReady: dateDaysAgo(2), diagnosis: 'Cable eDP deconnecte, reconnecte et teste', quote: 45, quoteApproved: true, notes: [{ id: 'n5', text: 'Probleme resolu en 2h', createdAt: dateDaysAgo(7), author: 'Sami Cherif' }], partsUsed: [] },
  { id: '7', trackingCode: 'HT-00007', clientName: 'Omar Dridi', phone: '+216 96 678 901', deviceType: 'ups', brand: 'APC', model: 'Back-UPS 650VA', serialNumber: 'SN789012', problemDescription: 'Batterie ne tient plus la charge, 5min dautonomie', status: 'in_repair', technician: 'Leila Bouzid', dateReceived: dateDaysAgo(3), diagnosis: 'Batterie 12V 7Ah completement usee', quote: 55, quoteApproved: true, notes: [{ id: 'n6', text: 'Batterie commandee, livraison demain', createdAt: dateDaysAgo(3), author: 'Leila Bouzid' }], partsUsed: [{ id: 'p6', name: 'Batterie APC 12V 7Ah', cost: 35, quantity: 1 }] },
  { id: '8', trackingCode: 'HT-00008', clientName: 'Sana Mejri', phone: '+216 94 789 012', deviceType: 'network', brand: 'TP-Link', model: 'Archer C6', serialNumber: 'SN890123', problemDescription: 'WiFi intermittant, deconnexions frequentes', status: 'received', technician: 'Leila Bouzid', dateReceived: dateDaysAgo(1), diagnosis: '', quote: 0, quoteApproved: false, notes: [], partsUsed: [] },
  { id: '9', trackingCode: 'HT-00009', clientName: 'Hichem Ben Ammar', phone: '+216 91 890 123', deviceType: 'laptop', brand: 'Acer', model: 'Aspire 5', serialNumber: 'SN901234', problemDescription: 'Probleme de charge, batterie gonflee', status: 'urgent', technician: 'Sami Cherif', dateReceived: dateDaysAgo(9), diagnosis: 'Batterie lithium-ion gonflee, risque de securite', quote: 65, quoteApproved: false, notes: [{ id: 'n7', text: 'Batterie gonflee - URGENT securite', createdAt: dateDaysAgo(8), author: 'Sami Cherif' }], partsUsed: [] },
  { id: '10', trackingCode: 'HT-00010', clientName: 'Yasmine Kchaou', phone: '+216 90 901 234', deviceType: 'desktop', brand: 'HP', model: 'ProDesk 400', serialNumber: 'SN012345', problemDescription: 'Pas daffichage, bip sonore au demarrage', status: 'in_diagnosis', technician: 'Rami Jlassi', dateReceived: dateDaysAgo(2), diagnosis: '', quote: 0, quoteApproved: false, notes: [], partsUsed: [] },
  { id: '11', trackingCode: 'HT-00011', clientName: 'Amine Ferjani', phone: '+216 99 012 345', deviceType: 'laptop', brand: 'Dell', model: 'Latitude 3520', serialNumber: 'SN112233', problemDescription: 'Chassis fissure, charniere cassee', status: 'in_repair', technician: 'Sami Cherif', dateReceived: dateDaysAgo(6), diagnosis: 'Charniere gauche cassee, coque superieure a remplacer', quote: 110, quoteApproved: true, notes: [{ id: 'n8', text: 'Pieces commandees chez fournisseur Dell', createdAt: dateDaysAgo(5), author: 'Sami Cherif' }], partsUsed: [{ id: 'p8', name: 'Charniere Dell Latitude 3520', cost: 45, quantity: 1 }, { id: 'p8b', name: 'Coque superieure Dell Latitude', cost: 40, quantity: 1 }] },
  { id: '12', trackingCode: 'HT-00012', clientName: 'Rania Saidi', phone: '+216 20 123 456', deviceType: 'printer', brand: 'Epson', model: 'L3150', serialNumber: 'SN223344', problemDescription: 'Impression floue avec des bandes blanches', status: 'ready', technician: 'Leila Bouzid', dateReceived: dateDaysAgo(4), dateReady: dateDaysAgo(1), diagnosis: 'Tete dimpression encrassee, nettoyage approfondi effectue', quote: 35, quoteApproved: true, notes: [{ id: 'n9', text: 'Nettoyage tete impression reussi', createdAt: dateDaysAgo(3), author: 'Leila Bouzid' }], partsUsed: [{ id: 'p9', name: 'Liquide nettoyage tete impression', cost: 8, quantity: 1 }] },
  { id: '13', trackingCode: 'HT-00013', clientName: 'Bilel Ayari', phone: '+216 21 234 567', deviceType: 'console', brand: 'Microsoft', model: 'Xbox Series S', serialNumber: 'SN334455', problemDescription: 'Lecteur ne lit plus les disques', status: 'waiting_parts', technician: 'Rami Jlassi', dateReceived: dateDaysAgo(10), diagnosis: 'Bloc optique lecteur laser use', quote: 85, quoteApproved: true, notes: [{ id: 'n10', text: 'Bloc optique commande, delai 1 semaine', createdAt: dateDaysAgo(9), author: 'Rami Jlassi' }], partsUsed: [{ id: 'p10', name: 'Bloc optique Xbox Series S', cost: 55, quantity: 1 }] },
  { id: '14', trackingCode: 'HT-00014', clientName: 'Lamia Haddad', phone: '+216 22 345 678', deviceType: 'laptop', brand: 'Apple', model: 'MacBook Air M1', serialNumber: 'SN445566', problemDescription: 'Ecran avec lignes verticales roses', status: 'urgent', technician: 'Sami Cherif', dateReceived: dateDaysAgo(5), diagnosis: 'Probleme puce T2 / flexgate', quote: 250, quoteApproved: false, notes: [{ id: 'n11', text: 'Client doit approuver devis de 250 DT', createdAt: dateDaysAgo(4), author: 'Sami Cherif' }], partsUsed: [] },
  { id: '15', trackingCode: 'HT-00015', clientName: 'Tarek Masmoudi', phone: '+216 23 456 789', deviceType: 'desktop', brand: 'Asus', model: 'ROG Strix', serialNumber: 'SN556677', problemDescription: 'Ventilateurs bruyants, temperature CPU elevee', status: 'received', technician: 'Rami Jlassi', dateReceived: dateDaysAgo(1), diagnosis: '', quote: 0, quoteApproved: false, notes: [], partsUsed: [] },
];

const defaultClients: Client[] = [
  { id: 'c1', name: 'Ahmed Ben Ali', phone: '+216 98 123 456', email: 'ahmed.benali@email.tn', address: '15 Rue Habib Bourguiba, Tunis', machines: defaultMachines.filter(m => m.clientName === 'Ahmed Ben Ali'), totalSpent: 320, lastVisit: dateDaysAgo(1) },
  { id: 'c2', name: 'Fatma Trabelsi', phone: '+216 98 234 567', email: 'fatma.trabelsi@email.tn', address: '28 Avenue Habib Thameur, Sfax', machines: defaultMachines.filter(m => m.clientName === 'Fatma Trabelsi'), totalSpent: 120, lastVisit: dateDaysAgo(4) },
  { id: 'c3', name: 'Karim Jlassi', phone: '+216 92 987 654', email: 'karim.jlassi@email.tn', address: '5 Rue de la Republique, Sousse', machines: defaultMachines.filter(m => m.clientName === 'Karim Jlassi'), totalSpent: 180, lastVisit: dateDaysAgo(7) },
  { id: 'c4', name: 'Mariem Gharbi', phone: '+216 95 345 678', email: 'mariem.gharbi@email.tn', address: '12 Avenue de Carthage, Tunis', machines: defaultMachines.filter(m => m.clientName === 'Mariem Gharbi'), totalSpent: 45, lastVisit: dateDaysAgo(2) },
  { id: 'c5', name: 'Mohamed Salah', phone: '+216 97 456 789', address: '3 Rue Ibn Khaldoun, Ariana', machines: defaultMachines.filter(m => m.clientName === 'Mohamed Salah'), totalSpent: 70, lastVisit: dateDaysAgo(6) },
  { id: 'c6', name: 'Nadia Khelifi', phone: '+216 93 567 890', email: 'nadia.khelifi@email.tn', address: '7 Rue du Commerce, Bizerte', machines: defaultMachines.filter(m => m.clientName === 'Nadia Khelifi'), totalSpent: 45, lastVisit: dateDaysAgo(2) },
  { id: 'c7', name: 'Omar Dridi', phone: '+216 96 678 901', address: '22 Rue des Jasmins, Nabeul', machines: defaultMachines.filter(m => m.clientName === 'Omar Dridi'), totalSpent: 55, lastVisit: dateDaysAgo(3) },
  { id: 'c8', name: 'Sana Mejri', phone: '+216 94 789 012', email: 'sana.mejri@email.tn', address: '9 Avenue Mohamed V, Tunis', machines: defaultMachines.filter(m => m.clientName === 'Sana Mejri'), totalSpent: 0, lastVisit: dateDaysAgo(1) },
];

const defaultActivities: Activity[] = [
  { id: 'a1', type: 'status_change', machineId: '1', machineTrackingCode: 'HT-00001', clientName: 'Ahmed Ben Ali', description: "Changed status to 'Ready for Delivery'", performedBy: 'Sami Cherif', timestamp: dateHoursAgo(2) },
  { id: 'a2', type: 'quote', machineId: '1', machineTrackingCode: 'HT-00001', clientName: 'Ahmed Ben Ali', description: 'Quote approved - 180 TND (screen replacement)', performedBy: 'Ahmed Ben Ali', timestamp: dateHoursAgo(4) },
  { id: 'a3', type: 'status_change', machineId: '2', machineTrackingCode: 'HT-00002', clientName: 'Fatma Trabelsi', description: "Changed status to 'In Repair'", performedBy: 'Rami Jlassi', timestamp: dateHoursAgo(5) },
  { id: 'a4', type: 'note', machineId: '3', machineTrackingCode: 'HT-00003', clientName: 'Karim Jlassi', description: 'Reminder sent - waiting for quote approval (72h)', performedBy: 'System', timestamp: dateHoursAgo(8) },
  { id: 'a5', type: 'delivery', machineId: '6', machineTrackingCode: 'HT-00006', clientName: 'Nadia Khelifi', description: 'Machine delivered - Lenovo ThinkPad', performedBy: 'Sami Cherif', timestamp: dateHoursAgo(12) },
  { id: 'a6', type: 'status_change', machineId: '4', machineTrackingCode: 'HT-00004', clientName: 'Mariem Gharbi', description: "Changed status to 'In Diagnosis'", performedBy: 'Leila Bouzid', timestamp: dateHoursAgo(14) },
  { id: 'a7', type: 'diagnosis', machineId: '2', machineTrackingCode: 'HT-00002', clientName: 'Fatma Trabelsi', description: 'Diagnosis complete - HDD failure confirmed', performedBy: 'Rami Jlassi', timestamp: dateHoursAgo(16) },
  { id: 'a8', type: 'callback', machineId: '3', machineTrackingCode: 'HT-00003', clientName: 'Karim Jlassi', description: 'Callback requested - no response in 72h', performedBy: 'System', timestamp: dateHoursAgo(20) },
  { id: 'a9', type: 'status_change', machineId: '7', machineTrackingCode: 'HT-00007', clientName: 'Omar Dridi', description: "Changed status to 'In Repair'", performedBy: 'Leila Bouzid', timestamp: dateHoursAgo(24) },
  { id: 'a10', type: 'note', machineId: '5', machineTrackingCode: 'HT-00005', clientName: 'Mohamed Salah', description: 'Thermal paste ordered - delivery expected tomorrow', performedBy: 'Rami Jlassi', timestamp: dateHoursAgo(28) },
  { id: 'a11', type: 'status_change', machineId: '12', machineTrackingCode: 'HT-00012', clientName: 'Rania Saidi', description: "Changed status to 'Ready for Delivery'", performedBy: 'Leila Bouzid', timestamp: dateHoursAgo(30) },
  { id: 'a12', type: 'delivery', machineId: '12', machineTrackingCode: 'HT-00012', clientName: 'Rania Saidi', description: 'Printer delivered - Epson L3150', performedBy: 'Leila Bouzid', timestamp: dateHoursAgo(32) },
  { id: 'a13', type: 'quote', machineId: '14', machineTrackingCode: 'HT-00014', clientName: 'Lamia Haddad', description: 'Quote sent - 250 TND (MacBook repair)', performedBy: 'Sami Cherif', timestamp: dateHoursAgo(36) },
  { id: 'a14', type: 'status_change', machineId: '8', machineTrackingCode: 'HT-00008', clientName: 'Sana Mejri', description: 'New machine received', performedBy: 'Leila Bouzid', timestamp: dateHoursAgo(40) },
  { id: 'a15', type: 'diagnosis', machineId: '10', machineTrackingCode: 'HT-00010', clientName: 'Yasmine Kchaou', description: 'Diagnosis started - beep codes indicate RAM issue', performedBy: 'Rami Jlassi', timestamp: dateHoursAgo(44) },
  { id: 'a16', type: 'note', machineId: '11', machineTrackingCode: 'HT-00011', clientName: 'Amine Ferjani', description: 'Parts ordered from Dell supplier', performedBy: 'Sami Cherif', timestamp: dateHoursAgo(48) },
  { id: 'a17', type: 'callback', machineId: '9', machineTrackingCode: 'HT-00009', clientName: 'Hichem Ben Ammar', description: 'Urgent - swollen battery safety risk', performedBy: 'System', timestamp: dateHoursAgo(52) },
  { id: 'a18', type: 'status_change', machineId: '13', machineTrackingCode: 'HT-00013', clientName: 'Bilel Ayari', description: "Changed status to 'Waiting for Parts'", performedBy: 'Rami Jlassi', timestamp: dateHoursAgo(56) },
  { id: 'a19', type: 'delivery', machineId: '6', machineTrackingCode: 'HT-00006', clientName: 'Nadia Khelifi', description: 'Client picked up repaired laptop', performedBy: 'Sami Cherif', timestamp: dateHoursAgo(60) },
  { id: 'a20', type: 'quote', machineId: '7', machineTrackingCode: 'HT-00007', clientName: 'Omar Dridi', description: 'Quote approved - 55 TND (battery replacement)', performedBy: 'Omar Dridi', timestamp: dateHoursAgo(64) },
];

/* Load from localStorage if available, otherwise use defaults */
export const machines: Machine[] = loadFromStorage<Machine[]>(STORAGE_KEYS.machines) || defaultMachines;
export const clients: Client[] = loadFromStorage<Client[]>(STORAGE_KEYS.clients) || defaultClients;
export const activities: Activity[] = loadFromStorage<Activity[]>(STORAGE_KEYS.activities) || defaultActivities;

export const technicians = [
  { id: 't1', name: 'Sami Cherif', role: 'Senior Technician', activeRepairs: 4 },
  { id: 't2', name: 'Rami Jlassi', role: 'Technician', activeRepairs: 3 },
  { id: 't3', name: 'Leila Bouzid', role: 'Technician', activeRepairs: 3 },
];

export const weeklyRepairData = [
  { day: 'Mon', received: 4, completed: 2 },
  { day: 'Tue', received: 3, completed: 3 },
  { day: 'Wed', received: 5, completed: 2 },
  { day: 'Thu', received: 2, completed: 4 },
  { day: 'Fri', received: 4, completed: 3 },
  { day: 'Sat', received: 6, completed: 5 },
  { day: 'Sun', received: 2, completed: 1 },
];
