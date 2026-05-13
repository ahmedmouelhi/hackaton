import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Phone,
  MoreVertical,
  ChevronLeft,
  Send,
  Mic,
  Paperclip,
  Smile,
  CheckCheck,
  Search,
  Plus,
  Stethoscope,
  Clock,
  Tag,
  Headphones,
  RotateCcw,
  MessageSquare,
  Signal,
  Battery,
  Wifi,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { machines } from '@/lib/mockData';
import type { Machine } from '@/types';

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface ChatMessage {
  id: string;
  direction: 'bot' | 'user' | 'system';
  content: string;
  timestamp: Date;
  type?: 'text' | 'menu' | 'template' | 'system';
  menuOptions?: MenuOption[];
  quickReplies?: string[];
  machine?: Machine;
}

interface MenuOption {
  number: number;
  label: string;
  icon?: string;
}

interface FlowState {
  flow: 'idle' | 'track_repair' | 'new_machine' | 'diagnosis' | 'hours_address' | 'prices' | 'technician';
  step: number;
  data: Record<string, string>;
  retries: number;
}

interface NewMachineForm {
  clientName: string;
  phone: string;
  deviceType: string;
  brand: string;
  model: string;
  problem: string;
  accessories: string;
  urgency: string;
  serviceType: string;
}

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

const now = () => new Date();

function formatTime(d: Date): string {
  return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

function generateId(): string {
  return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
}

function getInitialWelcomeMessage(): string {
  return '\ud83d\udd27 Bienvenue chez HakaTech !\n\nComment pouvons-nous vous aider aujourd\'hui ?\n\nVeuillez choisir une option :\n1. Suivre une r\u00e9paration\n2. D\u00e9poser une nouvelle machine\n3. Demander un diagnostic\n4. Conna\u00eetre les horaires et l\'adresse\n5. Demander les prix\n6. Parler avec un technicien\n\nR\u00e9pondez par un num\u00e9ro (1-6)';
}

const DEVICE_TYPES = ['laptop', 'desktop', 'printer', 'console', 'ups', 'network'] as const;

const PRICE_LIST = [
  { service: 'Diagnostic', price: '30 DT' },
  { service: 'Installation Windows', price: '50 DT' },
  { service: 'Remplacement \u00e9cran (15-17")', price: '150-250 DT' },
  { service: 'Remplacement clavier', price: '60-120 DT' },
  { service: 'R\u00e9paration carte m\u00e8re', price: '100-300 DT' },
  { service: 'Remplacement batterie', price: '50-150 DT' },
  { service: 'R\u00e9paration alimentation', price: '40-80 DT' },
  { service: 'Nettoyage + P\u00e2te thermique', price: '30 DT' },
  { service: 'R\u00e9cup\u00e9ration donn\u00e9es', price: '70-150 DT' },
  { service: 'Service \u00e0 domicile', price: '40 DT + d\u00e9placements' },
];

const EMPTY_MACHINE_FORM: NewMachineForm = {
  clientName: '', phone: '', deviceType: '', brand: '', model: '',
  problem: '', accessories: '', urgency: '', serviceType: '',
};

/* ------------------------------------------------------------------ */
/*  Sub-components                                                     */
/* ------------------------------------------------------------------ */

function TypingIndicator() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 10 }}
      transition={{ duration: 0.2 }}
      className="flex items-end gap-2"
    >
      <div className="w-8 h-8 rounded-full bg-[#25D366] flex items-center justify-center flex-shrink-0">
        <span className="text-white text-xs font-bold">H</span>
      </div>
      <div className="bg-white rounded-[0_8px_8px_8px] px-4 py-3 shadow-sm">
        <div className="flex gap-1 items-center">
          {[0, 1, 2].map(i => (
            <motion.span
              key={i}
              className="w-2 h-2 bg-[#9CA3AF] rounded-full inline-block"
              animate={{ y: [0, -5, 0] }}
              transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.15, ease: 'easeInOut' }}
            />
          ))}
        </div>
      </div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/*  Main Component                                                     */
/* ------------------------------------------------------------------ */

export default function WhatsApp() {
  /* State */
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [flow, setFlow] = useState<FlowState>({ flow: 'idle', step: 0, data: {}, retries: 0 });
  const [machineForm, setMachineForm] = useState<NewMachineForm>({ ...EMPTY_MACHINE_FORM });
  const [formStep, setFormStep] = useState(0);
  const [sessionCount, setSessionCount] = useState(0);
  const [quickReplies, setQuickReplies] = useState<string[]>(['1', '2', '3', '4', '5', '6']);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(false);

  const chatEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const addBotMessageRef = useRef<((content: string, type?: ChatMessage['type'], quickReplies?: string[]) => void) | null>(null);

  /* Scroll to bottom when messages change */
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  /* Send welcome message on mount */
  useEffect(() => {
    const timer = setTimeout(() => {
      addBotMessageRef.current?.(getInitialWelcomeMessage(), 'menu');
    }, 600);
    return () => clearTimeout(timer);
  }, []);

  /* ---------------------------------------------------------------- */
  /*  Message helpers                                                  */
  /* ---------------------------------------------------------------- */

  const addMessage = useCallback((msg: Omit<ChatMessage, 'id' | 'timestamp'>) => {
    const newMsg: ChatMessage = {
      ...msg,
      id: generateId(),
      timestamp: now(),
    };
    setMessages(prev => [...prev, newMsg]);
    setSessionCount(prev => prev + 1);
    return newMsg;
  }, []);

  const addBotMessage = useCallback((content: string, type: ChatMessage['type'] = 'text', quickReplies?: string[]) => {
    setIsTyping(true);
    const delay = Math.floor(Math.random() * 800) + 600;
    setTimeout(() => {
      setIsTyping(false);
      const msg: ChatMessage = {
        id: generateId(),
        direction: 'bot',
        content,
        timestamp: now(),
        type,
        quickReplies,
      };
      setMessages(prev => [...prev, msg]);
      setSessionCount(prev => prev + 1);
    }, delay);
  }, []);

  useEffect(() => {
    addBotMessageRef.current = addBotMessage;
  }, [addBotMessage]);

  const addUserMessage = useCallback((content: string) => {
    addMessage({ direction: 'user', content, type: 'text' });
  }, [addMessage]);

  /* ---------------------------------------------------------------- */
  /*  Flow handlers                                                    */
  /* ---------------------------------------------------------------- */

  const resetConversation = useCallback(() => {
    setMessages([]);
    setFlow({ flow: 'idle', step: 0, data: {}, retries: 0 });
    setMachineForm({ ...EMPTY_MACHINE_FORM });
    setFormStep(0);
    setInputValue('');
    setQuickReplies(['1', '2', '3', '4', '5', '6']);
    setTimeout(() => {
      addBotMessage(getInitialWelcomeMessage(), 'menu');
    }, 300);
  }, [addBotMessage]);

  const simulateIncomingMessage = useCallback(() => {
    const incomingMessages = [
      'Bonjour, je voudrais des informations sur vos services.',
      'Est-ce que vous r\u00e9parez les MacBook ?',
      'Quels sont vos horaires d\'ouverture ?',
      'Combien co\u00fbte un remplacement d\'\u00e9cran ?',
      'Je voudrais suivre ma r\u00e9paration.',
    ];
    const randomMsg = incomingMessages[Math.floor(Math.random() * incomingMessages.length)];
    addBotMessage(randomMsg, 'text');
  }, [addBotMessage]);

  /* ---------------------------------------------------------------- */
  /*  Menu option handlers                                             */
  /* ---------------------------------------------------------------- */

  const handleMenuOption = useCallback((option: number) => {
    addUserMessage(String(option));
    setQuickReplies([]);

    switch (option) {
      case 1:
        setFlow({ flow: 'track_repair', step: 1, data: {}, retries: 0 });
        setTimeout(() => addBotMessage('Veuillez entrer votre code de suivi (format : HT-XXXXX) :', 'text'), 800);
        setQuickReplies([]);
        break;
      case 2:
        setFlow({ flow: 'new_machine', step: 1, data: {}, retries: 0 });
        setMachineForm({ ...EMPTY_MACHINE_FORM });
        setFormStep(1);
        setTimeout(() => addBotMessage('Parfait ! Nous allons enregistrer votre machine.\n\n\u00c9tape 1/9 : Quel est votre nom complet ?', 'text'), 800);
        break;
      case 3:
        setFlow({ flow: 'diagnosis', step: 1, data: {}, retries: 0 });
        setTimeout(() => addBotMessage('Veuillez entrer votre code de suivi pour voir le diagnostic :', 'text'), 800);
        break;
      case 4:
        setFlow({ flow: 'hours_address', step: 1, data: {}, retries: 0 });
        setTimeout(() => {
          addBotMessage(
            '\ud83d\udd50 Nos horaires d\'ouverture :\n\nLundi - Vendredi : 9h00 - 18h00\nSamedi : 9h00 - 12h00\nDimanche : Ferm\u00e9\n\n\ud83d\udccd Notre adresse :\n15 Rue de la R\u00e9paration, Tunis',
            'text',
            ['Retour au menu']
          );
        }, 800);
        break;
      case 5:
        setFlow({ flow: 'prices', step: 1, data: {}, retries: 0 });
        setTimeout(() => {
          const priceText = '\ud83d\udcb5 Nos tarifs :\n\n' + PRICE_LIST.map(p => `${p.service} : ${p.price}`).join('\n') + '\n\nPour un devis personnalis\u00e9, visitez-nous ou appelez le +216 71 123 456.';
          addBotMessage(priceText, 'text', ['Retour au menu']);
        }, 800);
        break;
      case 6:
        setFlow({ flow: 'technician', step: 1, data: {}, retries: 0 });
        setTimeout(() => {
          addBotMessage('\ud83d\udcde Un technicien vous contactera sous peu.\n\nNotez notre num\u00e9ro : +216 71 123 456\n\nVous pouvez aussi nous contacter par WhatsApp au m\u00eame num\u00e9ro.', 'text', ['Retour au menu']);
        }, 800);
        break;
    }
  }, [addBotMessage, addUserMessage]);

  /* ---------------------------------------------------------------- */
  /*  Flow logic                                                       */
  /* ---------------------------------------------------------------- */

  const handleTrackRepair = useCallback((input: string) => {
    const code = input.trim().toUpperCase();
    const regex = /^HT-\d{5}$/;

    if (!regex.test(code)) {
      const newRetries = flow.retries + 1;
      if (newRetries >= 2) {
        addBotMessage('Code invalide. Retour au menu principal.', 'text', ['1', '2', '3', '4', '5', '6']);
        setFlow({ flow: 'idle', step: 0, data: {}, retries: 0 });
        setQuickReplies(['1', '2', '3', '4', '5', '6']);
      } else {
        setFlow(prev => ({ ...prev, retries: newRetries }));
        addBotMessage('Code invalide. Format attendu : HT-XXXXX (ex: HT-00001). Veuillez r\u00e9essayer :', 'text');
      }
      return;
    }

    const machine = machines.find(m => m.trackingCode === code);
    if (!machine) {
      const newRetries = flow.retries + 1;
      if (newRetries >= 2) {
        addBotMessage('Aucune machine trouv\u00e9e avec ce code. Retour au menu principal.', 'text', ['1', '2', '3', '4', '5', '6']);
        setFlow({ flow: 'idle', step: 0, data: {}, retries: 0 });
        setQuickReplies(['1', '2', '3', '4', '5', '6']);
      } else {
        setFlow(prev => ({ ...prev, retries: newRetries }));
        addBotMessage('Aucune machine trouv\u00e9e avec ce code. Veuillez r\u00e9essayer :', 'text');
      }
      return;
    }

    const statusLabels: Record<string, string> = {
      received: 'Re\u00e7u', in_diagnosis: 'En diagnostic', waiting_parts: 'En attente de pi\u00e8ces',
      in_repair: 'En r\u00e9paration', ready: 'Pr\u00eat', delivered: 'Livr\u00e9', urgent: 'Urgent',
    };

    const msg = `\u2705 Machine trouv\u00e9e !\n\n\ud83d\udce6 Code : ${machine.trackingCode}\n\ud83d\udd27 Appareil : ${machine.brand} ${machine.model}\n\ud83d\udcca Statut : ${statusLabels[machine.status] || machine.status}\n\ud83d\udc68\u200d\ud83d\udd27 Technicien : ${machine.technician}\n\ud83d\udcc5 Date de d\u00e9p\u00f4t : ${machine.dateReceived.toLocaleDateString('fr-FR')}${machine.diagnosis ? '\n\ud83d\udd0d Diagnostic : ' + machine.diagnosis : ''}${machine.quote ? '\n\ud83d\udcb5 Devis : ' + machine.quote + ' DT' + (machine.quoteApproved ? ' (Approuv\u00e9)' : ' (En attente)') : ''}`;

    addBotMessage(msg, 'text', ['1', '2', '3', '4', '5', '6']);
    setFlow({ flow: 'idle', step: 0, data: {}, retries: 0 });
    setQuickReplies(['1', '2', '3', '4', '5', '6']);
  }, [flow.retries, addBotMessage]);

  const handleNewMachine = useCallback((input: string) => {
    const currentForm = { ...machineForm };

    switch (formStep) {
      case 1:
        currentForm.clientName = input.trim();
        setMachineForm(currentForm);
        setFormStep(2);
        addBotMessage('\u00c9tape 2/9 : Votre num\u00e9ro de t\u00e9l\u00e9phone ?', 'text');
        break;
      case 2:
        currentForm.phone = input.trim();
        setMachineForm(currentForm);
        setFormStep(3);
        addBotMessage('\u00c9tape 3/9 : Quel type d\'appareil ?\n\n1. Ordinateur portable (Laptop)\n2. Ordinateur de bureau (Desktop)\n3. Imprimante\n4. Console de jeux\n5. Onduleur (UPS)\n6. \u00c9quipement r\u00e9seau', 'text', ['1', '2', '3', '4', '5', '6']);
        break;
      case 3: {
        const typeMap: Record<string, string> = { '1': 'laptop', '2': 'desktop', '3': 'printer', '4': 'console', '5': 'ups', '6': 'network' };
        const selected = typeMap[input.trim()];
        if (!selected) {
          addBotMessage('Veuillez choisir un num\u00e9ro entre 1 et 6.', 'text', ['1', '2', '3', '4', '5', '6']);
          return;
        }
        currentForm.deviceType = selected;
        setMachineForm(currentForm);
        setFormStep(4);
        setQuickReplies([]);
        addBotMessage('\u00c9tape 4/9 : Quelle est la marque de l\'appareil ?', 'text');
        break;
      }
      case 4:
        currentForm.brand = input.trim();
        setMachineForm(currentForm);
        setFormStep(5);
        addBotMessage('\u00c9tape 5/9 : Quel est le mod\u00e8le ?', 'text');
        break;
      case 5:
        currentForm.model = input.trim();
        setMachineForm(currentForm);
        setFormStep(6);
        addBotMessage('\u00c9tape 6/9 : D\u00e9crivez le probl\u00e8me :', 'text');
        break;
      case 6:
        currentForm.problem = input.trim();
        setMachineForm(currentForm);
        setFormStep(7);
        addBotMessage('\u00c9tape 7/9 : Quels accessoires sont inclus ? (chargeur, sac, etc.)', 'text', ['Aucun', 'Chargeur', 'Sac', 'Chargeur + Sac']);
        break;
      case 7:
        currentForm.accessories = input.trim();
        setMachineForm(currentForm);
        setFormStep(8);
        addBotMessage('\u00c9tape 8/9 : Quel est le niveau d\'urgence ?', 'text', ['Normal', 'Urgent']);
        break;
      case 8: {
        currentForm.urgency = input.trim();
        setMachineForm(currentForm);
        setFormStep(9);
        const summary = `\ud83d\udccb R\u00e9capitulatif de votre demande :\n\n\ud83d\udc64 Nom : ${currentForm.clientName}\n\ud83d\udcf1 T\u00e9l\u00e9phone : ${currentForm.phone}\n\ud83d\udcbb Appareil : ${currentForm.brand} ${currentForm.model} (${currentForm.deviceType})\n\ud83d\udd27 Probl\u00e8me : ${currentForm.problem}\n\ud83d\udecd\ufe0f Accessoires : ${currentForm.accessories}\n\u26a0\ufe0f Urgence : ${currentForm.urgency}\n\n\u00c9tape 9/9 : Type de service ?`;
        addBotMessage(summary, 'text', ['Atelier', 'A domicile']);
        break;
      }
      case 9: {
        currentForm.serviceType = input.trim();
        setMachineForm(currentForm);
        const trackingCode = `HT-${String(Math.floor(Math.random() * 90000) + 10000).padStart(5, '0')}`;
        addBotMessage(
          `\u2705 Machine enregistr\u00e9e avec succ\u00e8s !\n\n\ud83d\udce6 Votre code de suivi : ${trackingCode}\n\nConservez ce code pour suivre l\'\u00e9tat de votre r\u00e9paration.\n\nMerci de faire confiance \u00e0 HakaTech !`,
          'text',
          ['1', '2', '3', '4', '5', '6']
        );
        setFlow({ flow: 'idle', step: 0, data: {}, retries: 0 });
        setFormStep(0);
        setMachineForm({ ...EMPTY_MACHINE_FORM });
        setQuickReplies(['1', '2', '3', '4', '5', '6']);
        break;
      }
    }
  }, [formStep, machineForm, addBotMessage]);

  const handleDiagnosis = useCallback((input: string) => {
    const code = input.trim().toUpperCase();
    const regex = /^HT-\d{5}$/;

    if (!regex.test(code)) {
      const newRetries = flow.retries + 1;
      if (newRetries >= 2) {
        addBotMessage('Code invalide. Retour au menu principal.', 'text', ['1', '2', '3', '4', '5', '6']);
        setFlow({ flow: 'idle', step: 0, data: {}, retries: 0 });
        setQuickReplies(['1', '2', '3', '4', '5', '6']);
      } else {
        setFlow(prev => ({ ...prev, retries: newRetries }));
        addBotMessage('Format attendu : HT-XXXXX. Veuillez r\u00e9essayer :', 'text');
      }
      return;
    }

    const machine = machines.find(m => m.trackingCode === code);
    if (!machine) {
      const newRetries = flow.retries + 1;
      if (newRetries >= 2) {
        addBotMessage('Aucune machine trouv\u00e9e. Retour au menu principal.', 'text', ['1', '2', '3', '4', '5', '6']);
        setFlow({ flow: 'idle', step: 0, data: {}, retries: 0 });
        setQuickReplies(['1', '2', '3', '4', '5', '6']);
      } else {
        setFlow(prev => ({ ...prev, retries: newRetries }));
        addBotMessage('Aucune machine trouv\u00e9e. Veuillez r\u00e9essayer :', 'text');
      }
      return;
    }

    const statusLabels: Record<string, string> = {
      received: 'Re\u00e7u', in_diagnosis: 'En diagnostic', waiting_parts: 'En attente de pi\u00e8ces',
      in_repair: 'En r\u00e9paration', ready: 'Pr\u00eat', delivered: 'Livr\u00e9', urgent: 'Urgent',
    };

    const diagnosisMsg = `\ud83d\udd0d Rapport de diagnostic\n\n\ud83d\udce6 Code : ${machine.trackingCode}\n\ud83d\udd27 Appareil : ${machine.brand} ${machine.model}\n\ud83d\udcca Statut : ${statusLabels[machine.status] || machine.status}\n${machine.diagnosis ? '\n\ud83d\udccb Diagnostic : ' + machine.diagnosis : '\n\ud83d\udccb Diagnostic : En cours d\'analyse'}\n${machine.quote ? '\ud83d\udcb5 Devis estim\u00e9 : ' + machine.quote + ' DT' : ''}\n\n\ud83d\udcc5 D\u00e9lai estim\u00e9 : ${machine.status === 'ready' ? 'Pr\u00eat \u00e0 \u00eatre r\u00e9cup\u00e9r\u00e9' : machine.status === 'delivered' ? 'D\u00e9j\u00e0 livr\u00e9' : '2 \u00e0 5 jours ouvr\u00e9s'}`;

    addBotMessage(diagnosisMsg, 'text', ['1', '2', '3', '4', '5', '6']);
    setFlow({ flow: 'idle', step: 0, data: {}, retries: 0 });
    setQuickReplies(['1', '2', '3', '4', '5', '6']);
  }, [flow.retries, addBotMessage]);

  /* ---------------------------------------------------------------- */
  /*  Send handler                                                     */
  /* ---------------------------------------------------------------- */

  const handleSend = useCallback(() => {
    const text = inputValue.trim();
    if (!text) return;

    setInputValue('');
    addUserMessage(text);

    if (text.toLowerCase() === 'retour au menu') {
      setFlow({ flow: 'idle', step: 0, data: {}, retries: 0 });
      setQuickReplies(['1', '2', '3', '4', '5', '6']);
      setTimeout(() => addBotMessage(getInitialWelcomeMessage(), 'menu'), 800);
      return;
    }

    switch (flow.flow) {
      case 'idle': {
        const option = parseInt(text, 10);
        if (option >= 1 && option <= 6) {
          handleMenuOption(option);
        } else {
          addBotMessage('Veuillez choisir un num\u00e9ro entre 1 et 6, ou \u00e9crivez "retour au menu".', 'text', ['1', '2', '3', '4', '5', '6']);
        }
        break;
      }
      case 'track_repair':
        handleTrackRepair(text);
        break;
      case 'new_machine':
        handleNewMachine(text);
        break;
      case 'diagnosis':
        handleDiagnosis(text);
        break;
      case 'hours_address':
      case 'prices':
      case 'technician':
        setFlow({ flow: 'idle', step: 0, data: {}, retries: 0 });
        setQuickReplies(['1', '2', '3', '4', '5', '6']);
        setTimeout(() => addBotMessage(getInitialWelcomeMessage(), 'menu'), 400);
        break;
    }
  }, [inputValue, flow.flow, addUserMessage, addBotMessage, handleMenuOption, handleTrackRepair, handleNewMachine, handleDiagnosis]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSend();
  }, [handleSend]);

  /* ---------------------------------------------------------------- */
  /*  Render                                                           */
  /* ---------------------------------------------------------------- */

  return (
    <div className="flex flex-col xl:flex-row gap-6 h-full min-h-0">
      {/* Left: Phone Mockup */}
      <div className="flex-1 flex justify-center min-h-0">
        <motion.div
          initial={{ opacity: 0, x: -40 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] }}
          className="relative w-full max-w-[420px] flex-shrink-0"
        >
          {/* Phone Frame */}
          <div className="relative bg-[#1C1C1E] rounded-[40px] p-3 shadow-2xl">
            {/* Notch */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[120px] h-[28px] bg-[#1C1C1E] rounded-b-[14px] z-20" />

            {/* Screen */}
            <div className="relative bg-[#E5DDD5] rounded-[32px] overflow-hidden" style={{ height: 'calc(100dvh - 200px)', minHeight: '500px', maxHeight: '780px' }}>
              {/* WhatsApp Header */}
              <div className="bg-[#F0F2F5] border-b border-[#D1D7DB] pt-8 pb-2 px-3 flex items-center gap-2 z-10 relative">
                <button className="p-1 hover:bg-black/5 rounded-full transition-colors lg:hidden" aria-label="Back" title="Back">
                  <ChevronLeft className="w-5 h-5 text-[#54656F]" />
                </button>
                <div className="w-10 h-10 rounded-full bg-[#25D366] flex items-center justify-center flex-shrink-0">
                  <img src="/logo-icon.svg" alt="H" className="w-6 h-6" onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                  <span className="text-white text-sm font-bold absolute">H</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[16px] font-semibold text-[#111111] truncate">HakaTech</div>
                  <div className="text-[12px] text-[#54656F] flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-[#22c55e] inline-block" />
                    En ligne
                  </div>
                </div>
                <div className="flex items-center gap-2 text-[#54656F]">
                  <button className="p-2 hover:bg-black/5 rounded-full transition-colors hidden sm:block" aria-label="Call" title="Call">
                    <Phone className="w-5 h-5" />
                  </button>
                  <button className="p-2 hover:bg-black/5 rounded-full transition-colors" aria-label="More options" title="More options">
                    <MoreVertical className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Chat Area */}
              <div
                className="flex-1 overflow-y-auto px-3 py-4 space-y-3 scrollbar-thin"
                style={{
                  backgroundImage: 'radial-gradient(circle, rgba(0,0,0,0.03) 1px, transparent 1px)',
                  backgroundSize: '20px 20px',
                  height: 'calc(100% - 120px)',
                }}
              >
                <AnimatePresence initial={false}>
                  {messages.map((msg, idx) => {
                    const showDate = idx === 0 ||
                      msg.timestamp.toDateString() !== messages[idx - 1].timestamp.toDateString();

                    return (
                      <div key={msg.id}>
                        {showDate && (
                          <motion.div
                            initial={{ opacity: 0, y: -5 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="flex justify-center my-3"
                          >
                            <span className="bg-[#E1F3FB] text-[#54656F] text-[11px] px-3 py-1 rounded-full">
                              {msg.timestamp.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
                            </span>
                          </motion.div>
                        )}

                        {msg.direction === 'bot' && (
                          <motion.div
                            initial={{ opacity: 0, x: -30 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ duration: 0.25, ease: 'easeOut' }}
                            className="flex items-end gap-2"
                          >
                            <div className="w-8 h-8 rounded-full bg-[#25D366] flex items-center justify-center flex-shrink-0">
                              <span className="text-white text-xs font-bold">H</span>
                            </div>
                            <div className="bg-white rounded-[0_8px_8px_8px] px-3 py-2 shadow-sm max-w-[80%] relative">
                              <div className="text-[14px] text-[#111111] whitespace-pre-line leading-relaxed">
                                {msg.content}
                              </div>
                              <div className="text-[10px] text-[#9CA3AF] text-right mt-1">
                                {formatTime(msg.timestamp)}
                              </div>
                              {/* Left tail */}
                              <div className="absolute bottom-0 -left-[6px] w-0 h-0 border-b-[6px] border-b-white border-l-[6px] border-l-transparent" />
                            </div>
                          </motion.div>
                        )}

                        {msg.direction === 'user' && (
                          <motion.div
                            initial={{ opacity: 0, x: 30 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ duration: 0.25, ease: 'easeOut' }}
                            className="flex items-end gap-2 justify-end"
                          >
                            <div className="bg-[#D9FDD3] rounded-[8px_0_8px_8px] px-3 py-2 shadow-sm max-w-[80%] relative">
                              <div className="text-[14px] text-[#111111] whitespace-pre-line leading-relaxed">
                                {msg.content}
                              </div>
                              <div className="flex items-center justify-end gap-1 mt-1">
                                <span className="text-[10px] text-[#9CA3AF]">{formatTime(msg.timestamp)}</span>
                                <CheckCheck className="w-3 h-3 text-[#53BDEB]" />
                              </div>
                              {/* Right tail */}
                              <div className="absolute bottom-0 -right-[6px] w-0 h-0 border-b-[6px] border-b-[#D9FDD3] border-r-[6px] border-r-transparent" />
                            </div>
                          </motion.div>
                        )}
                      </div>
                    );
                  })}
                </AnimatePresence>

                <AnimatePresence>
                  {isTyping && <TypingIndicator />}
                </AnimatePresence>

                <div ref={chatEndRef} />
              </div>

              {/* Quick Replies */}
              <AnimatePresence>
                {quickReplies.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    className="flex gap-2 px-3 py-2 overflow-x-auto scrollbar-thin bg-[#F0F2F5] border-t border-[#D1D7DB]"
                  >
                    {quickReplies.map(reply => (
                      <motion.button
                        key={reply}
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => {
                          if (flow.flow === 'new_machine' && formStep === 3) {
                            setInputValue(reply);
                            handleSend();
                          } else if (flow.flow === 'idle' || (flow.flow === 'new_machine' && formStep > 0)) {
                            setInputValue(reply);
                            handleSend();
                          } else {
                            setInputValue(reply);
                            handleSend();
                          }
                        }}
                        className="flex-shrink-0 px-3 py-1.5 bg-white border border-[#D1D7DB] rounded-full text-[13px] text-[#111111] hover:bg-[#F5F5F5] transition-colors"
                      >
                        {reply}
                      </motion.button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Input Area */}
              <div className="bg-[#F0F2F5] px-3 py-2 flex items-center gap-2 border-t border-[#D1D7DB]">
                <button className="p-2 text-[#54656F] hover:bg-black/5 rounded-full transition-colors flex-shrink-0" aria-label="Emoji" title="Emoji">
                  <Smile className="w-5 h-5" />
                </button>
                <button className="p-2 text-[#54656F] hover:bg-black/5 rounded-full transition-colors flex-shrink-0" aria-label="Attach file" title="Attach file">
                  <Paperclip className="w-5 h-5" />
                </button>
                <input
                  ref={inputRef}
                  type="text"
                  value={inputValue}
                  onChange={e => setInputValue(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="\u00c9crivez un message..."
                  className="flex-1 bg-white rounded-full px-4 py-2 text-[14px] text-[#111111] placeholder:text-[#9CA3AF] outline-none border-none focus:ring-2 focus:ring-[#25D366]/30"
                />
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={handleSend}
                  className="p-2 rounded-full transition-colors flex-shrink-0"
                  style={{ backgroundColor: inputValue.trim() ? '#25D366' : 'transparent' }}
                >
                  {inputValue.trim() ? (
                    <Send className="w-5 h-5 text-white" />
                  ) : (
                    <Mic className="w-5 h-5 text-[#54656F]" />
                  )}
                </motion.button>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Right: Controls Panel */}
      <motion.div
        initial={{ opacity: 0, x: 40 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.4, delay: 0.15, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] }}
        className="w-full xl:w-[420px] flex-shrink-0 space-y-4 overflow-y-auto"
      >
        {/* Session Info */}
        <div className="bg-white dark:bg-dark-card rounded-card border border-border-light dark:border-dark-border p-4">
          <h3 className="text-h3 text-text-primary dark:text-dark-text mb-3">Session de Simulation</h3>
          <div className="space-y-2 text-small">
            <div className="flex justify-between">
              <span className="text-text-muted">Messages</span>
              <span className="font-medium text-text-primary dark:text-dark-text">{sessionCount}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-muted">Flux actuel</span>
              <span className="font-medium text-text-primary dark:text-dark-text capitalize">{flow.flow === 'idle' ? 'Menu principal' : flow.flow.replace('_', ' ')}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-muted">\u00c9tape</span>
              <span className="font-medium text-text-primary dark:text-dark-text">{formStep > 0 ? `${formStep}/9` : '-'}</span>
            </div>
            <div className="flex gap-2 mt-4">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={resetConversation}
                className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-white dark:bg-dark-card border border-border-light dark:border-dark-border rounded-button text-[13px] font-medium text-text-primary dark:text-dark-text hover:bg-[#F5F5F5] dark:hover:bg-dark-border transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                R\u00e9initialiser
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={simulateIncomingMessage}
                className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-white dark:bg-dark-card border border-border-light dark:border-dark-border rounded-button text-[13px] font-medium text-text-primary dark:text-dark-text hover:bg-[#F5F5F5] dark:hover:bg-dark-border transition-colors"
              >
                <MessageSquare className="w-4 h-4" />
                Message entrant
              </motion.button>
            </div>
          </div>
        </div>

        {/* Quick Menu Buttons */}
        <div className="bg-white dark:bg-dark-card rounded-card border border-border-light dark:border-dark-border p-4">
          <h3 className="text-h3 text-text-primary dark:text-dark-text mb-3">Options du Menu</h3>
          <div className="grid grid-cols-2 gap-2">
            {[
              { num: 1, label: 'Suivre r\u00e9paration', icon: Search },
              { num: 2, label: 'Nouvelle machine', icon: Plus },
              { num: 3, label: 'Diagnostic', icon: Stethoscope },
              { num: 4, label: 'Horaires', icon: Clock },
              { num: 5, label: 'Tarifs', icon: Tag },
              { num: 6, label: 'Technicien', icon: Headphones },
            ].map(item => (
              <motion.button
                key={item.num}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => handleMenuOption(item.num)}
                className="flex items-center gap-2 px-3 py-2.5 bg-teal-light dark:bg-teal-light/10 rounded-button text-[13px] font-medium text-brand-teal hover:bg-brand-teal hover:text-white transition-colors text-left"
              >
                <item.icon className="w-4 h-4 flex-shrink-0" />
                <span className="truncate">{item.num}. {item.label}</span>
              </motion.button>
            ))}
          </div>
        </div>

        {/* Phone Controls */}
        <div className="bg-white dark:bg-dark-card rounded-card border border-border-light dark:border-dark-border p-4">
          <h3 className="text-h3 text-text-primary dark:text-dark-text mb-3">Contr\u00f4les</h3>
          <div className="flex gap-2">
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={() => setIsMuted(!isMuted)}
              className="flex items-center gap-2 px-3 py-2 rounded-button text-[13px] font-medium transition-colors border"
              style={{
                backgroundColor: isMuted ? '#FEE2E2' : 'transparent',
                borderColor: isMuted ? '#FECACA' : '#E5E7EB',
                color: isMuted ? '#DC2626' : '#6B7280',
              }}
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              {isMuted ? 'Muet' : 'Son'}
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={() => setIsSpeakerOn(!isSpeakerOn)}
              className="flex items-center gap-2 px-3 py-2 rounded-button text-[13px] font-medium transition-colors border"
              style={{
                backgroundColor: isSpeakerOn ? '#E8F6F6' : 'transparent',
                borderColor: isSpeakerOn ? '#48babb' : '#E5E7EB',
                color: isSpeakerOn ? '#48babb' : '#6B7280',
              }}
            >
              <Volume2 className="w-4 h-4" />
              HP
            </motion.button>
          </div>
        </div>

        {/* Message Log */}
        <div className="bg-white dark:bg-dark-card rounded-card border border-border-light dark:border-dark-border p-4">
          <h3 className="text-h3 text-text-primary dark:text-dark-text mb-3">Historique ({messages.length})</h3>
          <div className="space-y-1 max-h-[200px] overflow-y-auto scrollbar-thin">
            {messages.length === 0 && (
              <p className="text-small text-text-muted text-center py-4">Aucun message</p>
            )}
            {messages.map(msg => (
              <div key={msg.id} className="flex items-center gap-2 text-[11px] py-1 border-b border-[#F3F4F6] last:border-0">
                <span className={`w-2 h-2 rounded-full flex-shrink-0 ${msg.direction === 'bot' ? 'bg-brand-teal' : msg.direction === 'user' ? 'bg-[#22c55e]' : 'bg-[#9CA3AF]'}`} />
                <span className="text-text-muted flex-shrink-0">{formatTime(msg.timestamp)}</span>
                <span className="text-text-secondary dark:text-dark-muted truncate flex-1">{msg.content.slice(0, 50)}{msg.content.length > 50 ? '...' : ''}</span>
              </div>
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
