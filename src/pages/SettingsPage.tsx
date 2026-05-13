import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Building2, MessageCircle, Users, Smartphone, Phone,
  Bell, Palette, Database, Save, RotateCcw, Plus,
  Pencil, Trash2, X, Check, Copy, Wifi, WifiOff, Eye, EyeOff,
  Download, Upload, ChevronUp, ChevronDown, Moon, Sun, Monitor,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

type SettingsTab = 'business' | 'autoreply' | 'whatsapp' | 'ivr' | 'users' | 'notifications' | 'appearance' | 'backup';

const tabs: { key: SettingsTab; label: string; icon: React.ElementType }[] = [
  { key: 'business', label: 'Informations Entreprise', icon: Building2 },
  { key: 'autoreply', label: 'Reponses Automatiques', icon: MessageCircle },
  { key: 'whatsapp', label: 'WhatsApp', icon: Smartphone },
  { key: 'ivr', label: 'IVR', icon: Phone },
  { key: 'users', label: 'Utilisateurs', icon: Users },
  { key: 'notifications', label: 'Notifications', icon: Bell },
  { key: 'appearance', label: 'Apparence', icon: Palette },
  { key: 'backup', label: 'Sauvegarde', icon: Database },
];

/* ------------------------------------------------------------------ */
/*  Main                                                              */
/* ------------------------------------------------------------------ */

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<SettingsTab>('business');
  const [mobileTabsOpen, setMobileTabsOpen] = useState(false);

  return (
    <div className="flex flex-col lg:flex-row gap-6">
      {/* Desktop sidebar tabs */}
      <nav className="hidden lg:flex flex-col w-[240px] flex-shrink-0 sticky top-0 self-start">
        <div className="bg-white dark:bg-dark-card rounded-card border border-border-light dark:border-dark-border overflow-hidden">
          {tabs.map(t => {
            const Icon = t.icon;
            const isActive = activeTab === t.key;
            return (
              <button
                key={t.key}
                onClick={() => setActiveTab(t.key)}
                className={cn(
                  'w-full flex items-center gap-3 h-11 px-4 text-sm font-medium transition-colors text-left',
                  isActive
                    ? 'bg-teal-light dark:bg-teal-light/10 text-brand-teal border-l-[3px] border-brand-teal'
                    : 'text-text-secondary dark:text-dark-muted hover:bg-[#F9FAFB] dark:hover:bg-dark-border border-l-[3px] border-transparent',
                )}
              >
                <Icon className="w-5 h-5 flex-shrink-0" />
                <span className="truncate">{t.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Mobile tab selector */}
      <div className="lg:hidden relative">
        <button
          onClick={() => setMobileTabsOpen(!mobileTabsOpen)}
          className="w-full flex items-center justify-between h-12 px-4 bg-white dark:bg-dark-card rounded-lg border border-border-light dark:border-dark-border text-sm font-medium text-text-primary dark:text-dark-text"
        >
          <div className="flex items-center gap-2">
            {(() => {
              const t = tabs.find(x => x.key === activeTab);
              if (!t) return null;
              const Icon = t.icon;
              return <><Icon className="w-4 h-4" /> {t.label}</>;
            })()}
          </div>
          {mobileTabsOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
        <AnimatePresence>
          {mobileTabsOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="absolute z-20 w-full mt-1 bg-white dark:bg-dark-card rounded-lg border border-border-light dark:border-dark-border shadow-lg overflow-hidden"
            >
              {tabs.map(t => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.key}
                    onClick={() => { setActiveTab(t.key); setMobileTabsOpen(false); }}
                    className={cn(
                      'w-full flex items-center gap-2 h-10 px-4 text-sm transition-colors',
                      activeTab === t.key
                        ? 'bg-teal-light dark:bg-teal-light/10 text-brand-teal'
                        : 'text-text-secondary dark:text-dark-muted hover:bg-[#F9FAFB] dark:hover:bg-dark-border',
                    )}
                  >
                    <Icon className="w-4 h-4" />
                    {t.label}
                  </button>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0 space-y-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2 }}
          >
            {activeTab === 'business' && <BusinessInfoTab />}
            {activeTab === 'autoreply' && <AutoReplyTab />}
            {activeTab === 'whatsapp' && <WhatsAppTab />}
            {activeTab === 'ivr' && <IvrTab />}
            {activeTab === 'users' && <UsersTab />}
            {activeTab === 'notifications' && <NotificationsTab />}
            {activeTab === 'appearance' && <AppearanceTab />}
            {activeTab === 'backup' && <BackupTab />}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ================================================================== */
/*  1. BUSINESS INFO                                                  */
/* ================================================================== */

function BusinessInfoTab() {
  const [form, setForm] = useState({
    name: 'HakaTech',
    address: '15 Rue Habib Bourguiba\n1000 Tunis, Tunisie',
    phone: '+216 71 123 456',
    email: 'contact@hakatech.tn',
    taxId: '1234567/A/B/C/000',
    weekdayOpen: '08:00',
    weekdayClose: '18:00',
    saturdayOpen: '08:00',
    saturdayClose: '13:00',
  });

  const update = (field: string, val: string) => setForm(prev => ({ ...prev, [field]: val }));

  const handleSave = () => {
    toast.success('Informations entreprise sauvegardees !');
  };

  return (
    <SettingsCard title="Informations Entreprise">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Field label="Nom de l'entreprise">
          <input
            type="text"
            value={form.name}
            onChange={e => update('name', e.target.value)}
            className="w-full h-11 px-3 rounded-lg border border-border-light dark:border-dark-border bg-white dark:bg-dark-card text-text-primary dark:text-dark-text focus:border-brand-teal focus:ring-[0_0_0_3px_rgba(72,186,187,0.15)] outline-none transition-all text-sm"
          />
        </Field>
        <Field label="Telephone">
          <input
            type="text"
            value={form.phone}
            onChange={e => update('phone', e.target.value)}
            className="w-full h-11 px-3 rounded-lg border border-border-light dark:border-dark-border bg-white dark:bg-dark-card text-text-primary dark:text-dark-text focus:border-brand-teal focus:ring-[0_0_0_3px_rgba(72,186,187,0.15)] outline-none transition-all text-sm"
          />
        </Field>
        <Field label="Adresse" className="md:col-span-2">
          <textarea
            rows={3}
            value={form.address}
            onChange={e => update('address', e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-border-light dark:border-dark-border bg-white dark:bg-dark-card text-text-primary dark:text-dark-text focus:border-brand-teal focus:ring-[0_0_0_3px_rgba(72,186,187,0.15)] outline-none transition-all text-sm resize-none"
          />
        </Field>
        <Field label="Email">
          <input
            type="email"
            value={form.email}
            onChange={e => update('email', e.target.value)}
            className="w-full h-11 px-3 rounded-lg border border-border-light dark:border-dark-border bg-white dark:bg-dark-card text-text-primary dark:text-dark-text focus:border-brand-teal focus:ring-[0_0_0_3px_rgba(72,186,187,0.15)] outline-none transition-all text-sm"
          />
        </Field>
        <Field label="Identifiant Fiscal (MF)">
          <input
            type="text"
            value={form.taxId}
            onChange={e => update('taxId', e.target.value)}
            className="w-full h-11 px-3 rounded-lg border border-border-light dark:border-dark-border bg-white dark:bg-dark-card text-text-primary dark:text-dark-text focus:border-brand-teal focus:ring-[0_0_0_3px_rgba(72,186,187,0.15)] outline-none transition-all text-sm"
          />
        </Field>
        <div className="md:col-span-2">
          <label className="text-sm font-medium text-text-secondary dark:text-dark-muted mb-2 block">
            Heures d&apos;ouverture (Semaine)
          </label>
          <div className="flex items-center gap-3">
            <input
              type="time"
              value={form.weekdayOpen}
              onChange={e => update('weekdayOpen', e.target.value)}
              className="h-11 px-3 rounded-lg border border-border-light dark:border-dark-border bg-white dark:bg-dark-card text-text-primary dark:text-dark-text focus:border-brand-teal outline-none text-sm"
            />
            <span className="text-text-muted">a</span>
            <input
              type="time"
              value={form.weekdayClose}
              onChange={e => update('weekdayClose', e.target.value)}
              className="h-11 px-3 rounded-lg border border-border-light dark:border-dark-border bg-white dark:bg-dark-card text-text-primary dark:text-dark-text focus:border-brand-teal outline-none text-sm"
            />
          </div>
        </div>
        <div className="md:col-span-2">
          <label className="text-sm font-medium text-text-secondary dark:text-dark-muted mb-2 block">
            Heures d&apos;ouverture (Samedi)
          </label>
          <div className="flex items-center gap-3">
            <input
              type="time"
              value={form.saturdayOpen}
              onChange={e => update('saturdayOpen', e.target.value)}
              className="h-11 px-3 rounded-lg border border-border-light dark:border-dark-border bg-white dark:bg-dark-card text-text-primary dark:text-dark-text focus:border-brand-teal outline-none text-sm"
            />
            <span className="text-text-muted">a</span>
            <input
              type="time"
              value={form.saturdayClose}
              onChange={e => update('saturdayClose', e.target.value)}
              className="h-11 px-3 rounded-lg border border-border-light dark:border-dark-border bg-white dark:bg-dark-card text-text-primary dark:text-dark-text focus:border-brand-teal outline-none text-sm"
            />
          </div>
        </div>
      </div>
      <div className="flex justify-end mt-6">
        <button
          onClick={handleSave}
          className="flex items-center gap-2 h-11 px-5 bg-brand-teal text-white rounded-lg text-sm font-medium hover:opacity-90 transition-opacity"
        >
          <Save className="w-4 h-4" />
          Sauvegarder
        </button>
      </div>
    </SettingsCard>
  );
}

/* ================================================================== */
/*  2. AUTO-REPLY                                                     */
/* ================================================================== */

function AutoReplyTab() {
  const [enabled, setEnabled] = useState(true);
  const [templateEnabled, setTemplateEnabled] = useState({
    welcome: true,
    status: true,
    quote: true,
    complete: true,
  });
  const [templates, setTemplates] = useState({
    welcome: 'Bienvenue chez HakaTech !\nVotre machine est entre de bonnes mains.\nUtilisez le menu ci-dessous pour suivre votre reparation.',
    status: 'Bonjour {nom},\nVotre machine {code} est actuellement : {statut}.\nNous vous notifierons des que possible.',
    quote: 'Bonjour {nom},\nLe devis pour votre machine {code} est de {montant} TND.\nRepondez par OUI pour approuver.',
    complete: 'Bonjour {nom},\nVotre machine {code} est prete a etre retiree !\nHeures d\'ouverture : Lun-Sam 8h-18h.',
  });

  const updateTemplate = (key: keyof typeof templates, val: string) =>
    setTemplates(prev => ({ ...prev, [key]: val }));

  const handleSave = () => {
    toast.success('Modeles de reponses sauvegardes !');
  };

  const toggles = [
    { key: 'welcome', label: 'Message de bienvenue' },
    { key: 'status', label: 'Mises a jour de statut' },
    { key: 'quote', label: 'Notifications de devis' },
    { key: 'complete', label: 'Alertes de completion' },
  ];

  return (
    <div className="space-y-6">
      <SettingsCard title="Reponses Automatiques">
        <Toggle label="Activer les reponses automatiques" checked={enabled} onChange={setEnabled} />
        <div className="mt-4 space-y-3">
          {toggles.map(t => (
            <div key={t.key} className="flex items-center justify-between py-2 border-b border-border-light dark:border-dark-border last:border-0">
              <span className="text-sm text-text-primary dark:text-dark-text">{t.label}</span>
              <ToggleSwitch checked={enabled && templateEnabled[t.key as keyof typeof templateEnabled]} onChange={() => setTemplateEnabled(prev => ({ ...prev, [t.key]: !prev[t.key as keyof typeof templateEnabled] }))} />
            </div>
          ))}
        </div>
      </SettingsCard>

      {enabled && (
        <SettingsCard title="Modeles de Messages">
          <div className="space-y-5">
            <div>
              <label className="text-sm font-medium text-text-secondary dark:text-dark-muted mb-1.5 block">
                Message de bienvenue
              </label>
              <textarea
                rows={3}
                value={templates.welcome}
                onChange={e => updateTemplate('welcome', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border-light dark:border-dark-border bg-white dark:bg-dark-card text-text-primary dark:text-dark-text focus:border-brand-teal outline-none text-sm resize-none"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-text-secondary dark:text-dark-muted mb-1.5 block">
                Modele de statut (variables: {'{nom}'}, {'{code}'}, {'{statut}'})
              </label>
              <textarea
                rows={3}
                value={templates.status}
                onChange={e => updateTemplate('status', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border-light dark:border-dark-border bg-white dark:bg-dark-card text-text-primary dark:text-dark-text focus:border-brand-teal outline-none text-sm resize-none"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-text-secondary dark:text-dark-muted mb-1.5 block">
                Modele de devis (variables: {'{nom}'}, {'{code}'}, {'{montant}'})
              </label>
              <textarea
                rows={3}
                value={templates.quote}
                onChange={e => updateTemplate('quote', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border-light dark:border-dark-border bg-white dark:bg-dark-card text-text-primary dark:text-dark-text focus:border-brand-teal outline-none text-sm resize-none"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-text-secondary dark:text-dark-muted mb-1.5 block">
                Modele de completion
              </label>
              <textarea
                rows={3}
                value={templates.complete}
                onChange={e => updateTemplate('complete', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border-light dark:border-dark-border bg-white dark:bg-dark-card text-text-primary dark:text-dark-text focus:border-brand-teal outline-none text-sm resize-none"
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 mt-6">
            <button
              onClick={() => setTemplates({
                welcome: 'Bienvenue chez HakaTech !\nVotre machine est entre de bonnes mains.',
                status: 'Bonjour {nom},\nVotre machine {code} est : {statut}.',
                quote: 'Bonjour {nom},\nLe devis pour {code} est de {montant} TND.',
                complete: 'Bonjour {nom},\nVotre machine {code} est prete !',
              })}
              className="flex items-center gap-2 h-11 px-4 border border-border-light dark:border-dark-border rounded-lg text-sm font-medium text-text-primary dark:text-dark-text hover:bg-brand-gray dark:hover:bg-dark-border transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              Reinitialiser
            </button>
            <button
              onClick={handleSave}
              className="flex items-center gap-2 h-11 px-5 bg-brand-teal text-white rounded-lg text-sm font-medium hover:opacity-90 transition-opacity"
            >
              <Save className="w-4 h-4" />
              Sauvegarder
            </button>
          </div>
        </SettingsCard>
      )}
    </div>
  );
}

/* ================================================================== */
/*  3. WHATSAPP                                                       */
/* ================================================================== */

function WhatsAppTab() {
  const [apiKeyVisible, setApiKeyVisible] = useState(false);
  const [connected] = useState(true);
  const [apiKey] = useState('whapi_xxxxxxxxxxxxxxxxxxxxxxxx');
  const [webhookUrl] = useState('https://api.hakatech.tn/webhook/whatsapp');
  const [templates, setTemplates] = useState([
    { id: '1', name: 'welcome_message', status: 'approved', language: 'fr', content: 'Bienvenue chez HakaTech !' },
    { id: '2', name: 'status_update', status: 'approved', language: 'fr', content: 'Votre machine {code} est {statut}.' },
    { id: '3', name: 'quote_notification', status: 'pending', language: 'fr', content: 'Devis de {montant} TND pour votre machine.' },
  ]);

  const copyWebhook = () => {
    navigator.clipboard.writeText(webhookUrl);
    toast.success('URL copiee !');
  };

  const testConnection = () => {
    toast.loading('Test en cours...');
    setTimeout(() => {
      toast.dismiss();
      toast.success('Connexion WhatsApp reussie !');
    }, 1500);
  };

  const deleteTemplate = (id: string) => {
    setTemplates(prev => prev.filter(t => t.id !== id));
    toast.success('Modele supprime');
  };

  return (
    <div className="space-y-6">
      <SettingsCard title="Configuration WhatsApp">
        <div className="space-y-4">
          <Field label="API Key">
            <div className="relative">
              <input
                type={apiKeyVisible ? 'text' : 'password'}
                value={apiKey}
                readOnly
                className="w-full h-11 pr-10 pl-3 rounded-lg border border-border-light dark:border-dark-border bg-white dark:bg-dark-card text-text-primary dark:text-dark-text text-sm"
              />
              <button
                onClick={() => setApiKeyVisible(!apiKeyVisible)}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-text-muted hover:text-text-primary transition-colors"
              >
                {apiKeyVisible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </Field>

          <Field label="Webhook URL">
            <div className="relative">
              <input
                type="text"
                value={webhookUrl}
                readOnly
                className="w-full h-11 pr-10 pl-3 rounded-lg border border-border-light dark:border-dark-border bg-[#F9FAFB] dark:bg-dark-border text-text-secondary dark:text-dark-muted text-sm"
              />
              <button
                onClick={copyWebhook}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-text-muted hover:text-text-primary transition-colors"
              >
                <Copy className="w-4 h-4" />
              </button>
            </div>
          </Field>

          <div className="flex items-center gap-4 pt-2">
            <div className="flex items-center gap-2">
              {connected ? (
                <>
                  <Wifi className="w-5 h-5 text-[#22c55e]" />
                  <span className="text-sm font-medium text-[#22c55e]">Connecte</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-5 h-5 text-[#ef4444]" />
                  <span className="text-sm font-medium text-[#ef4444]">Deconnecte</span>
                </>
              )}
            </div>
            <button
              onClick={testConnection}
              className="flex items-center gap-2 h-9 px-4 border border-border-light dark:border-dark-border rounded-lg text-sm font-medium text-text-primary dark:text-dark-text hover:bg-brand-gray dark:hover:bg-dark-border transition-colors"
            >
              Tester la connexion
            </button>
          </div>
        </div>
      </SettingsCard>

      <SettingsCard title="Modeles de Messages">
        <div className="space-y-3">
          {templates.map(t => (
            <div
              key={t.id}
              className="flex items-center justify-between p-3 rounded-lg border border-border-light dark:border-dark-border bg-[#FAFAFA] dark:bg-dark-border/50"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-text-primary dark:text-dark-text">{t.name}</span>
                  <span className={cn(
                    'text-[10px] font-medium px-2 py-0.5 rounded-full',
                    t.status === 'approved' ? 'bg-[#DCFCE7] text-[#166534]' : 'bg-[#FFEDD5] text-[#9A3412]',
                  )}>
                    {t.status}
                  </span>
                </div>
                <p className="text-xs text-text-muted dark:text-dark-muted mt-0.5 truncate">{t.content}</p>
              </div>
              <div className="flex items-center gap-1 ml-2">
                <button onClick={() => toast.info('Edit template (demo)')} className="p-1.5 rounded-md hover:bg-white dark:hover:bg-dark-card text-text-muted hover:text-text-primary transition-colors">
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => deleteTemplate(t.id)}
                  className="p-1.5 rounded-md hover:bg-white dark:hover:bg-dark-card text-text-muted hover:text-[#ef4444] transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
          <button
            onClick={() => {
              const newId = String(templates.length + 1);
              setTemplates(prev => [...prev, { id: newId, name: 'new_template', status: 'pending', language: 'fr', content: 'Nouveau modele...' }]);
              toast.success('Modele ajoute');
            }}
            className="flex items-center gap-2 h-10 px-4 border border-dashed border-border-light dark:border-dark-border rounded-lg text-sm font-medium text-text-secondary dark:text-dark-muted hover:border-brand-teal hover:text-brand-teal transition-colors"
          >
            <Plus className="w-4 h-4" />
            Ajouter un modele
          </button>
        </div>
      </SettingsCard>
    </div>
  );
}

/* ================================================================== */
/*  4. IVR                                                            */
/* ================================================================== */

function IvrTab() {
  const [voice, setVoice] = useState<'male' | 'female'>('female');
  const [language, setLanguage] = useState<'FR' | 'AR' | 'EN'>('FR');
  const [menuItems, setMenuItems] = useState([
    { key: 1, label: 'Suivre une reparation', action: 'Demander le code de suivi' },
    { key: 2, label: 'Nouvelle reparation', action: 'Redirection vers intake' },
    { key: 3, label: 'Demander un devis', action: 'Description du probleme' },
    { key: 4, label: 'Heures d\'ouverture', action: 'Lecture automatique' },
    { key: 5, label: 'Parler a un technicien', action: 'Transfert' },
  ]);
  const [ivrPhone] = useState('+216 71 987 654');

  const moveItem = (index: number, dir: -1 | 1) => {
    const newItems = [...menuItems];
    const swapIndex = index + dir;
    if (swapIndex < 0 || swapIndex >= newItems.length) return;
    [newItems[index], newItems[swapIndex]] = [newItems[swapIndex], newItems[index]];
    setMenuItems(newItems);
  };

  const handleSave = () => {
    toast.success('Configuration IVR sauvegardee !');
  };

  return (
    <div className="space-y-6">
      <SettingsCard title="Configuration IVR">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Numero IVR">
            <input
              type="text"
              value={ivrPhone}
              readOnly
              className="w-full h-11 px-3 rounded-lg border border-border-light dark:border-dark-border bg-[#F9FAFB] dark:bg-dark-border text-text-primary dark:text-dark-text text-sm"
            />
          </Field>
          <Field label="Langue">
            <div className="flex gap-2">
              {(['FR', 'AR', 'EN'] as const).map(l => (
                <button
                  key={l}
                  onClick={() => setLanguage(l)}
                  className={cn(
                    'h-11 px-4 rounded-lg text-sm font-medium border transition-colors',
                    language === l
                      ? 'bg-brand-teal text-white border-brand-teal'
                      : 'bg-white dark:bg-dark-card border-border-light dark:border-dark-border text-text-secondary dark:text-dark-muted hover:bg-brand-gray',
                  )}
                >
                  {l}
                </button>
              ))}
            </div>
          </Field>
          <Field label="Voix">
            <div className="flex gap-2">
              {(['female', 'male'] as const).map(v => (
                <button
                  key={v}
                  onClick={() => setVoice(v)}
                  className={cn(
                    'h-11 px-4 rounded-lg text-sm font-medium border capitalize transition-colors',
                    voice === v
                      ? 'bg-brand-teal text-white border-brand-teal'
                      : 'bg-white dark:bg-dark-card border-border-light dark:border-dark-border text-text-secondary dark:text-dark-muted hover:bg-brand-gray',
                  )}
                >
                  {v === 'female' ? 'Femme' : 'Homme'}
                </button>
              ))}
            </div>
          </Field>
          <Field label="Heures d'ouverture IVR">
            <div className="flex items-center gap-2">
              <input
                type="time"
                defaultValue="08:00"
                className="h-11 px-3 rounded-lg border border-border-light dark:border-dark-border bg-white dark:bg-dark-card text-text-primary dark:text-dark-text text-sm"
              />
              <span className="text-text-muted">-</span>
              <input
                type="time"
                defaultValue="18:00"
                className="h-11 px-3 rounded-lg border border-border-light dark:border-dark-border bg-white dark:bg-dark-card text-text-primary dark:text-dark-text text-sm"
              />
            </div>
          </Field>
        </div>
      </SettingsCard>

      <SettingsCard title="Options du Menu">
        <div className="space-y-2">
          {menuItems.map((item, i) => (
            <motion.div
              key={item.key}
              layout
              className="flex items-center gap-3 p-3 rounded-lg border border-border-light dark:border-dark-border bg-[#FAFAFA] dark:bg-dark-border/30"
            >
              <span className="w-7 h-7 rounded-full bg-brand-teal text-white text-xs font-bold flex items-center justify-center flex-shrink-0">
                {item.key}
              </span>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-text-primary dark:text-dark-text">{item.label}</div>
                <div className="text-xs text-text-muted dark:text-dark-muted">{item.action}</div>
              </div>
              <div className="flex items-center gap-0.5">
                <button
                  onClick={() => moveItem(i, -1)}
                  disabled={i === 0}
                  className="p-1 rounded hover:bg-white dark:hover:bg-dark-card disabled:opacity-30 text-text-muted transition-colors"
                >
                  <ChevronUp className="w-4 h-4" />
                </button>
                <button
                  onClick={() => moveItem(i, 1)}
                  disabled={i === menuItems.length - 1}
                  className="p-1 rounded hover:bg-white dark:hover:bg-dark-card disabled:opacity-30 text-text-muted transition-colors"
                >
                  <ChevronDown className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          ))}
        </div>
        <div className="flex justify-end mt-6">
          <button
            onClick={handleSave}
            className="flex items-center gap-2 h-11 px-5 bg-brand-teal text-white rounded-lg text-sm font-medium hover:opacity-90 transition-opacity"
          >
            <Save className="w-4 h-4" />
            Sauvegarder
          </button>
        </div>
      </SettingsCard>
    </div>
  );
}

/* ================================================================== */
/*  5. USERS                                                          */
/* ================================================================== */

function UsersTab() {
  const [showModal, setShowModal] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [users, setUsers] = useState([
    { id: '1', name: 'Admin HakaTech', email: 'admin@hakatech.tn', role: 'Admin' as string, status: 'active' as string },
    { id: '2', name: 'Sami Cherif', email: 'sami@hakatech.tn', role: 'Technicien' as string, status: 'active' as string },
    { id: '3', name: 'Rami Jlassi', email: 'rami@hakatech.tn', role: 'Technicien' as string, status: 'active' as string },
    { id: '4', name: 'Leila Bouzid', email: 'leila@hakatech.tn', role: 'Technicien' as string, status: 'inactive' as string },
  ]);
  const [newUser, setNewUser] = useState({ name: '', email: '', role: 'Technicien' as string });

  const openAddModal = () => {
    setEditingUserId(null);
    setNewUser({ name: '', email: '', role: 'Technicien' });
    setShowModal(true);
  };

  const openEditModal = (user: typeof users[0]) => {
    setEditingUserId(user.id);
    setNewUser({ name: user.name, email: user.email, role: user.role });
    setShowModal(true);
  };

  const saveUser = () => {
    if (!newUser.name || !newUser.email) {
      toast.error('Veuillez remplir tous les champs');
      return;
    }
    if (editingUserId) {
      setUsers(prev => prev.map(u =>
        u.id === editingUserId ? { ...u, ...newUser } : u,
      ));
      toast.success('Utilisateur modifie !');
    } else {
      setUsers(prev => [...prev, { id: String(Date.now()), ...newUser, status: 'active' }]);
      toast.success('Utilisateur ajoute !');
    }
    setNewUser({ name: '', email: '', role: 'Technicien' });
    setShowModal(false);
  };

  const toggleStatus = (id: string) => {
    setUsers(prev => prev.map(u =>
      u.id === id ? { ...u, status: u.status === 'active' ? 'inactive' : 'active' } : u,
    ));
    toast.success('Statut mis a jour');
  };

  const deleteUser = (id: string) => {
    setUsers(prev => prev.filter(u => u.id !== id));
    toast.success('Utilisateur supprime');
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-h2 text-text-primary dark:text-dark-text">Membres de l&apos;equipe</h2>
        <button
          onClick={openAddModal}
          className="flex items-center gap-2 h-11 px-4 bg-brand-teal text-white rounded-lg text-sm font-medium hover:opacity-90 transition-opacity"
        >
          <Plus className="w-4 h-4" />
          Ajouter
        </button>
      </div>

      <div className="bg-white dark:bg-dark-card rounded-card border border-border-light dark:border-dark-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#F9FAFB] dark:bg-dark-border text-left">
                <th className="px-4 py-3 text-xs font-medium uppercase tracking-wider text-text-muted dark:text-dark-muted">Nom</th>
                <th className="px-4 py-3 text-xs font-medium uppercase tracking-wider text-text-muted dark:text-dark-muted">Email</th>
                <th className="px-4 py-3 text-xs font-medium uppercase tracking-wider text-text-muted dark:text-dark-muted">Role</th>
                <th className="px-4 py-3 text-xs font-medium uppercase tracking-wider text-text-muted dark:text-dark-muted">Statut</th>
                <th className="px-4 py-3 text-xs font-medium uppercase tracking-wider text-text-muted dark:text-dark-muted">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3F4F6] dark:divide-dark-border">
              {users.map(u => (
                <tr key={u.id} className="hover:bg-[#FAFAFA] dark:hover:bg-dark-border/50 transition-colors">
                  <td className="px-4 py-3 font-medium text-text-primary dark:text-dark-text">{u.name}</td>
                  <td className="px-4 py-3 text-text-secondary dark:text-dark-muted">{u.email}</td>
                  <td className="px-4 py-3">
                    <span className={cn(
                      'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
                      u.role === 'Admin'
                        ? 'bg-[#DCFCE7] text-[#166534]'
                        : 'bg-[#F3F4F6] text-[#6B7280] dark:bg-dark-border dark:text-dark-muted',
                    )}>
                      {u.role}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => toggleStatus(u.id)}
                      className={cn(
                        'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium transition-colors',
                        u.status === 'active'
                          ? 'bg-[#DCFCE7] text-[#166534]'
                          : 'bg-[#FEE2E2] text-[#991B1B]',
                      )}
                    >
                      <span className={cn('w-1.5 h-1.5 rounded-full', u.status === 'active' ? 'bg-[#22c55e]' : 'bg-[#ef4444]')} />
                      {u.status === 'active' ? 'Actif' : 'Inactif'}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => openEditModal(u)}
                        className="p-1.5 rounded-md hover:bg-brand-gray dark:hover:bg-dark-border text-text-muted hover:text-text-primary transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => deleteUser(u.id)}
                        className="p-1.5 rounded-md hover:bg-brand-gray dark:hover:bg-dark-border text-text-muted hover:text-[#ef4444] transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit User Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowModal(false)}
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
                <h3 className="text-h3 text-text-primary dark:text-dark-text">
                  {editingUserId ? 'Modifier un utilisateur' : 'Ajouter un utilisateur'}
                </h3>
                <button onClick={() => setShowModal(false)} className="p-1 rounded-md hover:bg-brand-gray dark:hover:bg-dark-border text-text-muted transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="space-y-4">
                <Field label="Nom">
                  <input
                    type="text"
                    value={newUser.name}
                    onChange={e => setNewUser(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full h-11 px-3 rounded-lg border border-border-light dark:border-dark-border bg-white dark:bg-dark-card text-text-primary dark:text-dark-text focus:border-brand-teal outline-none text-sm"
                    placeholder="Nom complet"
                  />
                </Field>
                <Field label="Email">
                  <input
                    type="email"
                    value={newUser.email}
                    onChange={e => setNewUser(prev => ({ ...prev, email: e.target.value }))}
                    className="w-full h-11 px-3 rounded-lg border border-border-light dark:border-dark-border bg-white dark:bg-dark-card text-text-primary dark:text-dark-text focus:border-brand-teal outline-none text-sm"
                    placeholder="email@hakatech.tn"
                  />
                </Field>
                <Field label="Role">
                  <select
                    value={newUser.role}
                    onChange={e => setNewUser(prev => ({ ...prev, role: e.target.value as 'Admin' | 'Technicien' }))}
                    className="w-full h-11 px-3 rounded-lg border border-border-light dark:border-dark-border bg-white dark:bg-dark-card text-text-primary dark:text-dark-text focus:border-brand-teal outline-none text-sm"
                  >
                    <option value="Technicien">Technicien</option>
                    <option value="Admin">Admin</option>
                  </select>
                </Field>
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => setShowModal(false)}
                  className="h-11 px-4 border border-border-light dark:border-dark-border rounded-lg text-sm font-medium text-text-primary dark:text-dark-text hover:bg-brand-gray dark:hover:bg-dark-border transition-colors"
                >
                  Annuler
                </button>
                <button
                  onClick={saveUser}
                  className="flex items-center gap-2 h-11 px-5 bg-brand-teal text-white rounded-lg text-sm font-medium hover:opacity-90 transition-opacity"
                >
                  <Check className="w-4 h-4" />
                  {editingUserId ? 'Enregistrer' : 'Ajouter'}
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
/*  6. NOTIFICATIONS                                                  */
/* ================================================================== */

function NotificationsTab() {
  const [settings, setSettings] = useState({
    email: true,
    push: true,
    whatsapp: false,
    quietStart: '22:00',
    quietEnd: '08:00',
    dailySummary: true,
  });

  const update = (key: string, val: boolean | string) =>
    setSettings(prev => ({ ...prev, [key]: val }));

  const handleSave = () => {
    toast.success('Parametres de notifications sauvegardes !');
  };

  return (
    <SettingsCard title="Parametres de Notifications">
      <div className="space-y-4">
        <div className="flex items-center justify-between py-3 border-b border-border-light dark:border-dark-border">
          <div>
            <div className="text-sm font-medium text-text-primary dark:text-dark-text">Notifications Email</div>
            <div className="text-xs text-text-muted dark:text-dark-muted">Recevoir des emails pour les evenements importants</div>
          </div>
          <ToggleSwitch checked={settings.email} onChange={v => update('email', v)} />
        </div>
        <div className="flex items-center justify-between py-3 border-b border-border-light dark:border-dark-border">
          <div>
            <div className="text-sm font-medium text-text-primary dark:text-dark-text">Notifications Push</div>
            <div className="text-xs text-text-muted dark:text-dark-muted">Notifications dans le navigateur</div>
          </div>
          <ToggleSwitch checked={settings.push} onChange={v => update('push', v)} />
        </div>
        <div className="flex items-center justify-between py-3 border-b border-border-light dark:border-dark-border">
          <div>
            <div className="text-sm font-medium text-text-primary dark:text-dark-text">Notifications WhatsApp</div>
            <div className="text-xs text-text-muted dark:text-dark-muted">Envoyer des mises a jour par WhatsApp</div>
          </div>
          <ToggleSwitch checked={settings.whatsapp} onChange={v => update('whatsapp', v)} />
        </div>
        <div className="py-3 border-b border-border-light dark:border-dark-border">
          <label className="text-sm font-medium text-text-secondary dark:text-dark-muted mb-2 block">
            Heures de silence
          </label>
          <div className="flex items-center gap-3">
            <input
              type="time"
              value={settings.quietStart}
              onChange={e => update('quietStart', e.target.value)}
              className="h-11 px-3 rounded-lg border border-border-light dark:border-dark-border bg-white dark:bg-dark-card text-text-primary dark:text-dark-text text-sm"
            />
            <span className="text-text-muted">a</span>
            <input
              type="time"
              value={settings.quietEnd}
              onChange={e => update('quietEnd', e.target.value)}
              className="h-11 px-3 rounded-lg border border-border-light dark:border-dark-border bg-white dark:bg-dark-card text-text-primary dark:text-dark-text text-sm"
            />
          </div>
        </div>
        <div className="flex items-center justify-between py-3">
          <div>
            <div className="text-sm font-medium text-text-primary dark:text-dark-text">Resume quotidien</div>
            <div className="text-xs text-text-muted dark:text-dark-muted">Recevoir un resume quotidien par email</div>
          </div>
          <ToggleSwitch checked={settings.dailySummary} onChange={v => update('dailySummary', v)} />
        </div>
      </div>
      <div className="flex justify-end mt-6">
        <button
          onClick={handleSave}
          className="flex items-center gap-2 h-11 px-5 bg-brand-teal text-white rounded-lg text-sm font-medium hover:opacity-90 transition-opacity"
        >
          <Save className="w-4 h-4" />
          Sauvegarder
        </button>
      </div>
    </SettingsCard>
  );
}

/* ================================================================== */
/*  7. APPEARANCE                                                     */
/* ================================================================== */

function AppearanceTab() {
  const [darkMode, setDarkMode] = useState(() =>
    typeof window !== 'undefined' && document.documentElement.classList.contains('dark'),
  );
  const [compactMode, setCompactMode] = useState(false);
  const [lang, setLang] = useState('FR');
  const [tz, setTz] = useState('Africa/Tunis');

  const toggleDark = () => {
    const next = !darkMode;
    setDarkMode(next);
    if (next) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('darkMode', 'true');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('darkMode', 'false');
    }
    toast.success(`Mode ${next ? 'sombre' : 'clair'} active`);
  };

  const handleReset = () => {
    setCompactMode(false);
    setLang('FR');
    setTz('Africa/Tunis');
    toast.success('Parametres par defaut restaures');
  };

  return (
    <SettingsCard title="Apparence">
      <div className="space-y-4">
        <div className="flex items-center justify-between py-3 border-b border-border-light dark:border-dark-border">
          <div className="flex items-center gap-3">
            {darkMode ? <Moon className="w-5 h-5 text-[#a855f7]" /> : <Sun className="w-5 h-5 text-[#eab308]" />}
            <div>
              <div className="text-sm font-medium text-text-primary dark:text-dark-text">Mode sombre</div>
              <div className="text-xs text-text-muted dark:text-dark-muted">Activer le theme sombre</div>
            </div>
          </div>
          <ToggleSwitch checked={darkMode} onChange={toggleDark} />
        </div>

        <div className="flex items-center justify-between py-3 border-b border-border-light dark:border-dark-border">
          <div className="flex items-center gap-3">
            <Monitor className="w-5 h-5 text-text-muted" />
            <div>
              <div className="text-sm font-medium text-text-primary dark:text-dark-text">Mode compact</div>
              <div className="text-xs text-text-muted dark:text-dark-muted">Reduire l&apos;espacement des elements</div>
            </div>
          </div>
          <ToggleSwitch checked={compactMode} onChange={setCompactMode} />
        </div>

        <div className="py-3 border-b border-border-light dark:border-dark-border">
          <label className="text-sm font-medium text-text-secondary dark:text-dark-muted mb-2 block">
            Langue
          </label>
          <div className="flex gap-2">
            {(['FR', 'AR', 'EN'] as const).map(l => (
              <button
                key={l}
                onClick={() => setLang(l)}
                className={cn(
                  'h-10 px-4 rounded-lg text-sm font-medium border transition-colors',
                  lang === l
                    ? 'bg-brand-teal text-white border-brand-teal'
                    : 'bg-white dark:bg-dark-card border-border-light dark:border-dark-border text-text-secondary dark:text-dark-muted hover:bg-brand-gray',
                )}
              >
                {l}
              </button>
            ))}
          </div>
        </div>

        <div className="py-3">
          <label className="text-sm font-medium text-text-secondary dark:text-dark-muted mb-2 block">
            Fuseau horaire
          </label>
          <select
            value={tz}
            onChange={e => setTz(e.target.value)}
            className="w-full h-11 px-3 rounded-lg border border-border-light dark:border-dark-border bg-white dark:bg-dark-card text-text-primary dark:text-dark-text focus:border-brand-teal outline-none text-sm"
          >
            <option value="Africa/Tunis">Africa/Tunis (UTC+1)</option>
            <option value="Europe/Paris">Europe/Paris (UTC+1/+2)</option>
            <option value="UTC">UTC</option>
          </select>
        </div>
      </div>
      <div className="flex justify-end mt-6">
        <button
          onClick={handleReset}
          className="flex items-center gap-2 h-11 px-4 border border-border-light dark:border-dark-border rounded-lg text-sm font-medium text-text-primary dark:text-dark-text hover:bg-brand-gray dark:hover:bg-dark-border transition-colors"
        >
          <RotateCcw className="w-4 h-4" />
          Reinitialiser
        </button>
      </div>
    </SettingsCard>
  );
}

/* ================================================================== */
/*  8. BACKUP                                                         */
/* ================================================================== */

function BackupTab() {
  const [autoBackup, setAutoBackup] = useState(true);
  const [frequency, setFrequency] = useState('daily');
  const [backingUp, setBackingUp] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleBackupNow = () => {
    setBackingUp(true);
    setTimeout(() => {
      setBackingUp(false);
      toast.success('Sauvegarde terminee !');
    }, 2000);
  };

  const exportJSON = () => {
    const data = {
      machines: [],
      clients: [],
      settings: {},
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hakatech_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Export JSON telecharge !');
  };

  const handleImport = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="space-y-6">
      <SettingsCard title="Sauvegarde">
        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 rounded-lg bg-[#F9FAFB] dark:bg-dark-border">
            <div>
              <div className="text-sm font-medium text-text-primary dark:text-dark-text">Derniere sauvegarde</div>
              <div className="text-xs text-text-muted dark:text-dark-muted">{new Date().toLocaleString('fr-FR')}</div>
            </div>
            <button
              onClick={handleBackupNow}
              disabled={backingUp}
              className="flex items-center gap-2 h-10 px-4 bg-brand-teal text-white rounded-lg text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-60"
            >
              {backingUp ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <Database className="w-4 h-4" />
              )}
              {backingUp ? 'Sauvegarde...' : 'Sauvegarder maintenant'}
            </button>
          </div>

          <div className="flex items-center justify-between py-3 border-b border-border-light dark:border-dark-border">
            <div>
              <div className="text-sm font-medium text-text-primary dark:text-dark-text">Sauvegarde automatique</div>
              <div className="text-xs text-text-muted dark:text-dark-muted">Sauvegarder automatiquement les donnees</div>
            </div>
            <ToggleSwitch checked={autoBackup} onChange={setAutoBackup} />
          </div>

          {autoBackup && (
            <div className="py-2">
              <label className="text-sm font-medium text-text-secondary dark:text-dark-muted mb-2 block">
                Frequence
              </label>
              <select
                value={frequency}
                onChange={e => setFrequency(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-border-light dark:border-dark-border bg-white dark:bg-dark-card text-text-primary dark:text-dark-text focus:border-brand-teal outline-none text-sm"
              >
                <option value="daily">Quotidienne</option>
                <option value="weekly">Hebdomadaire</option>
                <option value="monthly">Mensuelle</option>
              </select>
            </div>
          )}
        </div>
      </SettingsCard>

      <SettingsCard title="Import / Export">
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={exportJSON}
            className="flex items-center justify-center gap-2 h-11 px-6 bg-white dark:bg-dark-card border border-border-light dark:border-dark-border rounded-lg text-sm font-medium text-text-primary dark:text-dark-text hover:bg-brand-gray dark:hover:bg-dark-border transition-colors"
          >
            <Download className="w-4 h-4" />
            Exporter JSON
          </button>
          <button
            onClick={handleImport}
            className="flex items-center justify-center gap-2 h-11 px-6 bg-white dark:bg-dark-card border border-border-light dark:border-dark-border rounded-lg text-sm font-medium text-text-primary dark:text-dark-text hover:bg-brand-gray dark:hover:bg-dark-border transition-colors"
          >
            <Upload className="w-4 h-4" />
            Importer des donnees
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,.csv"
            className="hidden"
            onChange={e => {
              const file = e.target.files?.[0];
              if (!file) return;
              const reader = new FileReader();
              reader.onload = (event) => {
                try {
                  const text = event.target?.result as string;
                  if (file.name.endsWith('.json')) {
                    JSON.parse(text);
                    toast.success(`Fichier JSON "${file.name}" importe avec succes`);
                  } else {
                    toast.success(`Fichier CSV "${file.name}" importe avec succes`);
                  }
                } catch {
                  toast.error('Erreur lors de l\'import du fichier');
                }
              };
              reader.readAsText(file);
            }}
          />
        </div>
      </SettingsCard>
    </div>
  );
}

/* ================================================================== */
/*  Shared UI                                                         */
/* ================================================================== */

function SettingsCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white dark:bg-dark-card rounded-card border border-border-light dark:border-dark-card p-4 sm:p-6">
      <h2 className="text-h2 text-text-primary dark:text-dark-text mb-4">{title}</h2>
      {children}
    </div>
  );
}

function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label className="text-sm font-medium text-text-secondary dark:text-dark-muted mb-1.5 block">{label}</label>
      {children}
    </div>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between py-2">
      <span className="text-sm font-medium text-text-primary dark:text-dark-text">{label}</span>
      <ToggleSwitch checked={checked} onChange={onChange} />
    </div>
  );
}

function ToggleSwitch({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!checked)}
      className={cn(
        'relative w-11 h-6 rounded-full transition-colors duration-200 flex items-center',
        checked ? 'bg-brand-teal' : 'bg-[#D1D5DB] dark:bg-[#4B5563]',
      )}
    >
      <motion.div
        animate={{ x: checked ? 22 : 2 }}
        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
        className="w-5 h-5 rounded-full bg-white shadow-sm"
      />
    </button>
  );
}
