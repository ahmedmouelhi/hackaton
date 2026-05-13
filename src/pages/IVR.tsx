import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Phone,
  PhoneOff,
  Mic,
  MicOff,
  Volume2,
  Delete,
  Play,
  Trash2,
  Clock,
  PhoneIncoming,
  Settings,
  Signal,
} from 'lucide-react';

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface CallLogEntry {
  id: string;
  time: string;
  duration: number;
  dialedDigits: string;
  menuPath: string;
  recordingLength: number;
  optionSelected: string;
  result: string;
}

type CallState = 'idle' | 'calling' | 'connected' | 'recording' | 'ended';

interface IVRMenu {
  key: string;
  text: string;
  action: 'menu' | 'redirect' | 'input' | 'recording' | 'repeat' | 'back';
  target?: string;
}

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

function formatTime(d: Date): string {
  return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function generateId(): string {
  return `call_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
}

/* ------------------------------------------------------------------ */
/*  IVR Menu Data                                                      */
/* ------------------------------------------------------------------ */

const WELCOME_MESSAGE = 'Bienvenue chez HakaTech, votre service de r\u00e9paration informatique.';

const MAIN_MENU = `Pour suivre une r\u00e9paration, tapez 1.
Pour d\u00e9poser une nouvelle machine, tapez 2.
Pour conna\u00eetre nos horaires et adresse, tapez 3.
Pour le service \u00e0 domicile, tapez 4.
Pour parler avec un technicien, tapez 5.
Pour r\u00e9p\u00e9ter ce menu, tapez \u00e9toile.`;

const HOURS_MESSAGE = `Nous sommes ouverts du lundi au vendredi, de 9h00 \u00e0 18h00.
Le samedi de 9h00 \u00e0 12h00.
Nous sommes ferm\u00e9s le dimanche.
Notre adresse est : 15 Rue de la R\u00e9paration, Tunis.
Pour revenir au menu principal, tapez di\u00e8se.`;

const TECHNICIAN_MESSAGE = `Tous nos techniciens sont actuellement occup\u00e9s.
Veuillez laisser un message apr\u00e8s le bip.
Votre message sera transmis \u00e0 notre \u00e9quipe sous peu.`;

const HOME_SERVICE_ZONES = `Zones desservies : Tunis centre, Ariana, La Marsa, Carthage, Sidi Bou Sa\u00efd, Le Kram.
Pour une intervention aujourd'hui, tapez 1.
Pour demain, tapez 2.
Pour revenir au menu principal, tapez di\u00e8se.`;

const NEW_MACHINE_MESSAGE = `Pour d\u00e9poser une nouvelle machine, nous vous invitons \u00e0 visiter notre atelier \u00e0 l'adresse : 15 Rue de la R\u00e9paration, Tunis.
Vous pouvez aussi utiliser notre service WhatsApp au +216 98 123 456.
Pour revenir au menu principal, tapez di\u00e8se.`;

/* ------------------------------------------------------------------ */
/*  Keypad Data                                                        */
/* ------------------------------------------------------------------ */

const KEYPAD_KEYS = [
  { digit: '1', letters: '' },
  { digit: '2', letters: 'ABC' },
  { digit: '3', letters: 'DEF' },
  { digit: '4', letters: 'GHI' },
  { digit: '5', letters: 'JKL' },
  { digit: '6', letters: 'MNO' },
  { digit: '7', letters: 'PQRS' },
  { digit: '8', letters: 'TUV' },
  { digit: '9', letters: 'WXYZ' },
  { digit: '*', letters: '' },
  { digit: '0', letters: '+' },
  { digit: '#', letters: '' },
] as const;

/* ------------------------------------------------------------------ */
/*  Recording Waveform Component (isolated for performance)            */
/* ------------------------------------------------------------------ */

const RecordingWaveform = () => {
  return (
    <div className="flex items-center gap-[2px] h-8">
      {Array.from({ length: 20 }).map((_, i) => (
        <motion.div
          key={i}
          className="w-[3px] bg-[#ef4444] rounded-full"
          animate={{
            height: [4, 16 + Math.random() * 16, 4],
          }}
          transition={{
            duration: 0.4 + Math.random() * 0.3,
            repeat: Infinity,
            delay: i * 0.03,
            ease: 'easeInOut',
          }}
        />
      ))}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/*  Main Component                                                     */
/* ------------------------------------------------------------------ */

export default function IVR() {
  /* State */
  const [callState, setCallState] = useState<CallState>('idle');
  const [dialedDigits, setDialedDigits] = useState('');
  const [callDuration, setCallDuration] = useState(0);
  const [callTimerInterval, setCallTimerInterval] = useState<ReturnType<typeof setInterval> | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(false);
  const [isIncoming, setIsIncoming] = useState(false);
  const [screenText, setScreenText] = useState('');
  const [isTypingText, setIsTypingText] = useState(false);
  const [activeMenuLevel, setActiveMenuLevel] = useState('Accueil');
  const [flashedKey, setFlashedKey] = useState<string | null>(null);
  const [callLog, setCallLog] = useState<CallLogEntry[]>([]);
  const [showSettings, setShowSettings] = useState(false);
  const [language, setLanguage] = useState<'fr' | 'ar' | 'en'>('fr');
  const [voiceSpeed, setVoiceSpeed] = useState(1);

  const typewriterRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const recordingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const handleIVRInputRef = useRef<((key: string) => void) | null>(null);
  const [recordingDuration, setRecordingDuration] = useState(0);

  /* Call log mock data */
  useEffect(() => {
    const mockLogs: CallLogEntry[] = [
      { id: 'c1', time: '09:15:32', duration: 45, dialedDigits: '1', menuPath: 'Accueil > Suivi', recordingLength: 0, optionSelected: '1 - Suivi', result: 'Code HT-00001 trouv\u00e9' },
      { id: 'c2', time: '10:22:11', duration: 120, dialedDigits: '2', menuPath: 'Accueil > Nouveau', recordingLength: 0, optionSelected: '2 - Nouveau', result: 'Info transmise' },
      { id: 'c3', time: '11:05:47', duration: 78, dialedDigits: '5', menuPath: 'Accueil > Technicien', recordingLength: 15, optionSelected: '5 - Technicien', result: 'Message enregistr\u00e9' },
      { id: 'c4', time: '14:30:22', duration: 32, dialedDigits: '3', menuPath: 'Accueil > Horaires', recordingLength: 0, optionSelected: '3 - Horaires', result: 'Info lue' },
      { id: 'c5', time: '16:12:05', duration: 180, dialedDigits: '14', menuPath: 'Accueil > Domicile', recordingLength: 0, optionSelected: '4 - Domicile', result: 'RDV demain' },
    ];
    setCallLog(mockLogs);
  }, []);

  /* ---------------------------------------------------------------- */
  /*  Typewriter effect                                                */
  /* ---------------------------------------------------------------- */

  const typeText = useCallback((text: string, onComplete?: () => void) => {
    setIsTypingText(true);
    setScreenText('');
    let idx = 0;
    const chars = text.split('');

    const typeNext = () => {
      if (idx < chars.length) {
        setScreenText(text.slice(0, idx + 1));
        idx++;
        typewriterRef.current = setTimeout(typeNext, 30 / voiceSpeed);
      } else {
        setIsTypingText(false);
        onComplete?.();
      }
    };

    typeNext();
  }, [voiceSpeed]);

  const clearTypewriter = useCallback(() => {
    if (typewriterRef.current) clearTimeout(typewriterRef.current);
    setIsTypingText(false);
  }, []);

  /* ---------------------------------------------------------------- */
  /*  Timer                                                            */
  /* ---------------------------------------------------------------- */

  const startTimer = useCallback(() => {
    const interval = setInterval(() => {
      setCallDuration(prev => prev + 1);
    }, 1000);
    setCallTimerInterval(interval);
  }, []);

  const stopTimer = useCallback(() => {
    if (callTimerInterval) {
      clearInterval(callTimerInterval);
      setCallTimerInterval(null);
    }
  }, [callTimerInterval]);

  /* ---------------------------------------------------------------- */
  /*  Recording                                                        */
  /* ---------------------------------------------------------------- */

  const startRecording = useCallback(() => {
    setRecordingDuration(0);
    const interval = setInterval(() => {
      setRecordingDuration(prev => prev + 1);
    }, 1000);
    recordingTimerRef.current = interval;
  }, []);

  const stopRecording = useCallback(() => {
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
  }, []);

  /* ---------------------------------------------------------------- */
  /*  Call lifecycle                                                   */
  /* ---------------------------------------------------------------- */

  const startCall = useCallback(() => {
    setCallState('calling');
    setCallDuration(0);
    setDialedDigits('');
    setScreenText('');
    setActiveMenuLevel('Appel en cours...');
    setRecordingDuration(0);

    setTimeout(() => {
      setCallState('connected');
      setActiveMenuLevel('Menu principal');
      startTimer();
      typeText(WELCOME_MESSAGE, () => {
        setTimeout(() => {
          typeText(MAIN_MENU);
        }, 500);
      });
    }, 1500);
  }, [startTimer, typeText]);

  const endCall = useCallback(() => {
    stopTimer();
    stopRecording();
    clearTypewriter();

    const duration = callDuration;
    const newLog: CallLogEntry = {
      id: generateId(),
      time: formatTime(new Date()),
      duration,
      dialedDigits,
      menuPath: activeMenuLevel,
      recordingLength: recordingDuration,
      optionSelected: dialedDigits || 'Aucune',
      result: callState === 'recording' ? 'Message enregistr\u00e9' : 'Appel termin\u00e9',
    };

    setCallLog(prev => [newLog, ...prev]);
    setCallState('ended');
    setScreenText('Appel termin\u00e9.');
    setActiveMenuLevel('Fin');

    setTimeout(() => {
      setCallState('idle');
      setScreenText('');
      setDialedDigits('');
      setCallDuration(0);
      setRecordingDuration(0);
      setActiveMenuLevel('Accueil');
    }, 2000);
  }, [stopTimer, stopRecording, clearTypewriter, callDuration, dialedDigits, activeMenuLevel, recordingDuration, callState]);

  const simulateIncoming = useCallback(() => {
    setIsIncoming(true);
    setTimeout(() => {
      setIsIncoming(false);
      startCall();
    }, 2000);
  }, [startCall]);

  /* ---------------------------------------------------------------- */
  /*  DTMF / Key press                                                  */
  /* ---------------------------------------------------------------- */

  const handleKeyPress = useCallback((key: string) => {
    if (callState !== 'connected' && callState !== 'recording') return;

    setFlashedKey(key);
    setTimeout(() => setFlashedKey(null), 150);

    if (callState === 'recording') {
      setDialedDigits(prev => (prev + key).slice(-15));
      return;
    }

    setDialedDigits(prev => (prev + key).slice(-15));

    /* IVR Logic - always call latest closure via ref */
    handleIVRInputRef.current?.(key);
  }, [callState]);

  const handleIVRInput = useCallback((key: string) => {
    clearTypewriter();

    switch (activeMenuLevel) {
      case 'Menu principal':
      case 'Accueil':
        switch (key) {
          case '1':
            setActiveMenuLevel('Suivi r\u00e9paration');
            typeText('Veuillez entrer votre code de suivi chiffre par chiffre, puis tapez di\u00e8se pour confirmer.');
            break;
          case '2':
            setActiveMenuLevel('Nouvelle machine');
            typeText(NEW_MACHINE_MESSAGE);
            break;
          case '3':
            setActiveMenuLevel('Horaires');
            typeText(HOURS_MESSAGE);
            break;
          case '4':
            setActiveMenuLevel('Service domicile');
            typeText(HOME_SERVICE_ZONES);
            break;
          case '5':
            setActiveMenuLevel('Technicien');
            typeText(TECHNICIAN_MESSAGE, () => {
              setTimeout(() => {
                setCallState('recording');
                startRecording();
                setScreenText('Enregistrement en cours...');
              }, 500);
            });
            break;
          case '*':
            typeText(MAIN_MENU);
            break;
          case '0':
            typeText(MAIN_MENU);
            break;
        }
        break;

      case 'Suivi r\u00e9paration':
        if (key === '#') {
          const code = dialedDigits.replace(/\*/g, '').replace(/#/g, '');
          if (code.length >= 4) {
            const mockCode = `HT-${String(Math.floor(Math.random() * 90000) + 10000).padStart(5, '0')}`;
            setActiveMenuLevel('Suivi > Statut');
            typeText(`Code ${mockCode} re\u00e7u. Votre machine est actuellement en r\u00e9paration. D\u00e9lai estim\u00e9 : 2 \u00e0 3 jours. Pour entendre le diagnostic, tapez 1. Pour les co\u00fbts, tapez 2. Pour revenir au menu principal, tapez 0.`);
          } else {
            typeText('Code invalide. Veuillez r\u00e9essayer ou tapez 0 pour revenir au menu principal.');
          }
          setDialedDigits('');
        }
        break;

      case 'Suivi > Statut':
        switch (key) {
          case '1':
            typeText('Diagnostic : Remplacement de carte graphique n\u00e9cessaire. P\u00e2te thermique \u00e0 changer. Co\u00fbt estim\u00e9 : 180 DT. Pour approuver, tapez 1. Pour revenir au menu, tapez 0.');
            break;
          case '2':
            typeText('Co\u00fbt total estim\u00e9 : 180 DT. Main d\'\u0153uvre : 50 DT. Pi\u00e8ces : 130 DT. Pour approuver, tapez 1. Pour revenir au menu, tapez 0.');
            break;
          case '0':
            setActiveMenuLevel('Menu principal');
            typeText(MAIN_MENU);
            break;
        }
        break;

      case 'Nouvelle machine':
      case 'Horaires':
        if (key === '#' || key === '0') {
          setActiveMenuLevel('Menu principal');
          typeText(MAIN_MENU);
        }
        break;

      case 'Service domicile':
        if (key === '1') {
          typeText('Intervention aujourd\'hui demand\u00e9e. Un technicien sera envoy\u00e9 entre 14h00 et 18h00. Merci de votre confiance. Tapez di\u00e8se pour revenir au menu principal.');
        } else if (key === '2') {
          typeText('Rendez-vous demain confirm\u00e9. Notre technicien arrivera entre 9h00 et 12h00. Tapez di\u00e8se pour revenir au menu principal.');
        } else if (key === '#' || key === '0') {
          setActiveMenuLevel('Menu principal');
          typeText(MAIN_MENU);
        }
        break;

      case 'Technicien':
        if (key === '#') {
          stopRecording();
          setCallState('connected');
          setActiveMenuLevel('Message enregistr\u00e9');
          typeText('Votre message a \u00e9t\u00e9 enregistr\u00e9. Un technicien vous rappellera sous peu. Merci de faire confiance \u00e0 HakaTech. Tapez 0 pour revenir au menu principal.');
        }
        break;

      case 'Message enregistr\u00e9':
        if (key === '0') {
          setActiveMenuLevel('Menu principal');
          typeText(MAIN_MENU);
        }
        break;

      default:
        if (key === '0' || key === '#') {
          setActiveMenuLevel('Menu principal');
          typeText(MAIN_MENU);
        }
        break;
    }
  }, [activeMenuLevel, clearTypewriter, dialedDigits, startRecording, stopRecording, typeText]);

  // Keep ref pointing to latest handleIVRInput to avoid stale closures
  handleIVRInputRef.current = handleIVRInput;

  /* ---------------------------------------------------------------- */
  /*  Delete last digit                                                */
  /* ---------------------------------------------------------------- */

  const handleDelete = useCallback(() => {
    setDialedDigits(prev => prev.slice(0, -1));
  }, []);

  /* ---------------------------------------------------------------- */
  /*  Cleanup on unmount                                               */
  /* ---------------------------------------------------------------- */

  useEffect(() => {
    return () => {
      stopTimer();
      stopRecording();
      clearTypewriter();
    };
  }, [stopTimer, stopRecording, clearTypewriter]);

  /* ---------------------------------------------------------------- */
  /*  Render                                                           */
  /* ---------------------------------------------------------------- */

  return (
    <div className="flex flex-col xl:flex-row gap-6 h-full min-h-0">
      {/* Left: Phone Interface */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] }}
        className="flex-1 flex flex-col items-center gap-6"
      >
        {/* Phone Body */}
        <div className="w-full max-w-[400px] bg-[#1C1C1E] rounded-[36px] p-4 shadow-2xl">
          {/* Call Status Display */}
          <div className="relative bg-gradient-to-b from-[#1C1C1E] to-[#111111] rounded-t-[28px] pt-6 pb-4 px-4 text-center overflow-hidden min-h-[140px] flex flex-col items-center justify-center">
            {/* Incoming call banner */}
            <AnimatePresence>
              {isIncoming && (
                <motion.div
                  initial={{ y: -40, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -40, opacity: 0 }}
                  className="absolute top-0 left-0 right-0 bg-[#ef4444] text-white text-center py-2 text-sm font-medium flex items-center justify-center gap-2 z-10"
                >
                  <PhoneIncoming className="w-4 h-4" />
                  Appel entrant...
                </motion.div>
              )}
            </AnimatePresence>

            {/* Status / Company */}
            <motion.div
              animate={callState === 'calling' ? { scale: [1, 1.05, 1] } : {}}
              transition={{ duration: 1.5, repeat: callState === 'calling' ? Infinity : 0 }}
            >
              <h3 className="text-white text-[16px] font-semibold">
                {callState === 'idle' ? 'HakaTech Repair Service' :
                 callState === 'calling' ? 'Appel en cours...' :
                 callState === 'connected' ? 'Connect\u00e9' :
                 callState === 'recording' ? 'Enregistrement...' :
                 'Appel termin\u00e9'}
              </h3>
            </motion.div>

            <p className="text-[#9CA3AF] text-[14px] mt-1">{activeMenuLevel}</p>

            {/* Timer */}
            <div className="text-white text-[36px] font-mono mt-2 tabular-nums">
              {formatDuration(callDuration)}
            </div>

            {/* Waveform (when connected) */}
            {callState === 'connected' && !isTypingText && (
              <div className="flex items-center gap-[2px] mt-2 h-5">
                {[0, 1, 2, 3].map(i => (
                  <motion.div
                    key={i}
                    className="w-[3px] bg-[#48babb] rounded-full"
                    animate={{ height: [6, 12 + Math.sin(i) * 8, 6] }}
                    transition={{ duration: 0.5 + i * 0.1, repeat: Infinity, ease: 'easeInOut' }}
                  />
                ))}
              </div>
            )}

            {/* Recording waveform */}
            {callState === 'recording' && <RecordingWaveform />}

            {/* Recording timer */}
            {callState === 'recording' && (
              <div className="text-[#ef4444] text-[14px] mt-1 font-mono tabular-nums">
                Enregistrement : {formatDuration(recordingDuration)}
              </div>
            )}
          </div>

          {/* Text Display (typewriter) */}
          <div className="bg-[#111111] px-4 py-3 min-h-[80px]">
            <p className="text-[#E5E7EB] text-[13px] leading-relaxed whitespace-pre-line min-h-[20px]">
              {screenText}
              {isTypingText && <span className="inline-block w-[2px] h-[14px] bg-[#48babb] ml-[1px] animate-pulse" />}
            </p>
          </div>

          {/* Dialed Digits Display */}
          <div className="bg-[#111111] px-4 py-2 flex items-center justify-center min-h-[48px] relative border-t border-[#2C2C2E]">
            <span className="text-white text-[28px] font-mono tracking-wider tabular-nums">
              {dialedDigits || '\u00a0'}
            </span>
            {dialedDigits.length > 0 && (
              <motion.button
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                onClick={handleDelete}
                className="absolute right-4 p-1 text-[#9CA3AF] hover:text-white transition-colors"
              >
                <Delete className="w-5 h-5" />
              </motion.button>
            )}
          </div>

          {/* Keypad Grid */}
          <div className="bg-[#111111] px-4 pb-4 rounded-b-[28px]">
            <div className="grid grid-cols-3 gap-3 mt-3">
              {KEYPAD_KEYS.map(key => (
                <motion.button
                  key={key.digit}
                  whileHover={callState === 'connected' || callState === 'recording' ? { backgroundColor: '#3A3A3C' } : {}}
                  whileTap={callState === 'connected' || callState === 'recording' ? { scale: 0.92 } : {}}
                  onClick={() => handleKeyPress(key.digit)}
                  disabled={callState !== 'connected' && callState !== 'recording'}
                  className="relative w-full aspect-square rounded-full flex flex-col items-center justify-center transition-colors select-none"
                  style={{
                    backgroundColor: flashedKey === key.digit ? '#48babb' : '#2C2C2E',
                    border: '1px solid #3A3A3C',
                    boxShadow: flashedKey === key.digit ? '0 0 20px rgba(72,186,187,0.5)' : 'none',
                    opacity: callState === 'connected' || callState === 'recording' ? 1 : 0.4,
                    cursor: callState === 'connected' || callState === 'recording' ? 'pointer' : 'not-allowed',
                  }}
                >
                  <span className="text-white text-[24px] font-semibold">{key.digit}</span>
                  {key.letters && (
                    <span className="text-[#9CA3AF] text-[10px] tracking-wider">{key.letters}</span>
                  )}
                </motion.button>
              ))}
            </div>

            {/* Call Controls Row */}
            <div className="flex items-center justify-center gap-6 mt-5">
              {/* Mute */}
              <motion.button
                whileTap={{ scale: 0.92 }}
                onClick={() => setIsMuted(!isMuted)}
                className="w-14 h-14 rounded-full flex items-center justify-center transition-colors border"
                style={{
                  backgroundColor: isMuted ? '#FEE2E2' : '#2C2C2E',
                  borderColor: isMuted ? '#FECACA' : '#3A3A3C',
                }}
              >
                {isMuted ? (
                  <MicOff className="w-6 h-6 text-[#ef4444]" />
                ) : (
                  <Mic className="w-6 h-6 text-white" />
                )}
              </motion.button>

              {/* Call / Hangup */}
              {callState === 'idle' || callState === 'ended' ? (
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.92 }}
                  onClick={startCall}
                  className="relative w-16 h-16 rounded-full bg-[#22c55e] flex items-center justify-center shadow-lg"
                >
                  <motion.div
                    animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0, 0.3] }}
                    transition={{ duration: 2, repeat: Infinity }}
                    className="absolute inset-0 rounded-full bg-[#22c55e]"
                  />
                  <Phone className="w-7 h-7 text-white relative z-10" />
                </motion.button>
              ) : (
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.92 }}
                  onClick={endCall}
                  className="w-16 h-16 rounded-full bg-[#ef4444] flex items-center justify-center shadow-lg transition-colors"
                >
                  <PhoneOff className="w-7 h-7 text-white" />
                </motion.button>
              )}

              {/* Speaker */}
              <motion.button
                whileTap={{ scale: 0.92 }}
                onClick={() => setIsSpeakerOn(!isSpeakerOn)}
                className="w-14 h-14 rounded-full flex items-center justify-center transition-colors border"
                style={{
                  backgroundColor: isSpeakerOn ? '#E8F6F6' : '#2C2C2E',
                  borderColor: isSpeakerOn ? '#48babb' : '#3A3A3C',
                }}
              >
                <Volume2 className={`w-6 h-6 ${isSpeakerOn ? 'text-[#48babb]' : 'text-white'}`} />
              </motion.button>
            </div>

            {/* Recording hint */}
            {callState === 'recording' && (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center text-[#9CA3AF] text-[12px] mt-3"
              >
                Tapez # pour terminer l&apos;enregistrement
              </motion.p>
            )}
          </div>
        </div>
      </motion.div>

      {/* Right: Call Log & Controls */}
      <motion.div
        initial={{ opacity: 0, x: 40 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.4, delay: 0.15, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] }}
        className="w-full xl:w-[480px] flex-shrink-0 space-y-4 overflow-y-auto"
      >
        {/* Controls Card */}
        <div className="bg-white dark:bg-dark-card rounded-card border border-border-light dark:border-dark-border p-4">
          <h3 className="text-h3 text-text-primary dark:text-dark-text mb-3">Contr\u00f4les d&apos;Appel</h3>
          <div className="flex flex-wrap gap-2">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={startCall}
              disabled={callState !== 'idle' && callState !== 'ended'}
              className="flex items-center gap-2 px-4 py-2 bg-[#22c55e] text-white rounded-button text-[13px] font-medium hover:bg-[#16a34a] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Phone className="w-4 h-4" />
              Nouvel appel
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={simulateIncoming}
              disabled={callState !== 'idle' && callState !== 'ended'}
              className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-dark-card border border-border-light dark:border-dark-border rounded-button text-[13px] font-medium text-text-primary dark:text-dark-text hover:bg-[#F5F5F5] dark:hover:bg-dark-border transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <PhoneIncoming className="w-4 h-4" />
              Simuler entrant
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setShowSettings(!showSettings)}
              className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-dark-card border border-border-light dark:border-dark-border rounded-button text-[13px] font-medium text-text-primary dark:text-dark-text hover:bg-[#F5F5F5] dark:hover:bg-dark-border transition-colors"
            >
              <Settings className="w-4 h-4" />
              Param\u00e8tres
            </motion.button>
          </div>

          {/* Settings Panel */}
          <AnimatePresence>
            {showSettings && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <div className="mt-4 pt-4 border-t border-border-light dark:border-dark-border space-y-3">
                  {/* Language */}
                  <div>
                    <label className="text-small text-text-muted block mb-1">Langue</label>
                    <div className="flex gap-2">
                      {(['fr', 'ar', 'en'] as const).map(lang => (
                        <button
                          key={lang}
                          onClick={() => setLanguage(lang)}
                          className={`px-3 py-1.5 rounded-button text-[13px] font-medium transition-colors border ${
                            language === lang
                              ? 'bg-[#E8F6F6] border-[#48babb] text-brand-teal'
                              : 'bg-white dark:bg-dark-card border-border-light dark:border-dark-border text-text-secondary dark:text-dark-muted hover:bg-[#F5F5F5]'
                          }`}
                        >
                          {lang === 'fr' ? 'Fran\u00e7ais' : lang === 'ar' ? 'Arabe' : 'English'}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Voice Speed */}
                  <div>
                    <label className="text-small text-text-muted block mb-1">
                      Vitesse voix : {voiceSpeed}x
                    </label>
                    <input
                      type="range"
                      min={0.5}
                      max={2}
                      step={0.5}
                      value={voiceSpeed}
                      onChange={e => setVoiceSpeed(parseFloat(e.target.value))}
                      className="w-full accent-brand-teal"
                    />
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Current Status */}
        <div className="bg-white dark:bg-dark-card rounded-card border border-border-light dark:border-dark-border p-4">
          <h3 className="text-h3 text-text-primary dark:text-dark-text mb-3">\u00c9tat Actuel</h3>
          <div className="space-y-2 text-small">
            <div className="flex justify-between">
              <span className="text-text-muted">\u00c9tat</span>
              <span className={`font-medium ${
                callState === 'idle' ? 'text-[#9CA3AF]' :
                callState === 'calling' ? 'text-[#f97316]' :
                callState === 'connected' ? 'text-[#22c55e]' :
                callState === 'recording' ? 'text-[#ef4444]' :
                'text-[#9CA3AF]'
              }`}>
                {callState === 'idle' ? 'Inactif' :
                 callState === 'calling' ? 'Appel en cours...' :
                 callState === 'connected' ? 'Connect\u00e9' :
                 callState === 'recording' ? 'Enregistrement' :
                 'Termin\u00e9'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-muted">Dur\u00e9e</span>
              <span className="font-medium text-text-primary dark:text-dark-text font-mono tabular-nums">
                {formatDuration(callDuration)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-muted">Niveau menu</span>
              <span className="font-medium text-text-primary dark:text-dark-text">{activeMenuLevel}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-muted">Chiffres tap\u00e9s</span>
              <span className="font-medium text-text-primary dark:text-dark-text font-mono">
                {dialedDigits || '-'}
              </span>
            </div>
          </div>
        </div>

        {/* Call Log */}
        <div className="bg-white dark:bg-dark-card rounded-card border border-border-light dark:border-dark-border p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-h3 text-text-primary dark:text-dark-text">Journal d&apos;Appels</h3>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setCallLog([])}
              className="p-1.5 text-[#9CA3AF] hover:text-[#ef4444] transition-colors"
              title="Vider le journal"
            >
              <Trash2 className="w-4 h-4" />
            </motion.button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-[#E5E7EB] dark:border-dark-border">
                  <th className="text-[11px] font-medium text-text-muted uppercase tracking-wider pb-2 pr-2">Heure</th>
                  <th className="text-[11px] font-medium text-text-muted uppercase tracking-wider pb-2 pr-2">Dur\u00e9e</th>
                  <th className="text-[11px] font-medium text-text-muted uppercase tracking-wider pb-2 pr-2">Option</th>
                  <th className="text-[11px] font-medium text-text-muted uppercase tracking-wider pb-2">R\u00e9sultat</th>
                </tr>
              </thead>
              <tbody>
                <AnimatePresence>
                  {callLog.map((entry, idx) => (
                    <motion.tr
                      key={entry.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ delay: idx * 0.03 }}
                      className="border-b border-[#F3F4F6] dark:border-dark-border/50 last:border-0 hover:bg-[#FAFAFA] dark:hover:bg-dark-border/30 transition-colors"
                    >
                      <td className="py-2 pr-2 text-[13px] text-text-primary dark:text-dark-text whitespace-nowrap">
                        <div className="flex items-center gap-1">
                          <Clock className="w-3 h-3 text-text-muted" />
                          {entry.time}
                        </div>
                      </td>
                      <td className="py-2 pr-2 text-[13px] text-text-secondary dark:text-dark-muted font-mono tabular-nowrap whitespace-nowrap">
                        {formatDuration(entry.duration)}
                      </td>
                      <td className="py-2 pr-2 text-[13px] text-text-primary dark:text-dark-text whitespace-nowrap">
                        <span className="px-2 py-0.5 bg-teal-light dark:bg-teal-light/10 text-brand-teal rounded-pill text-[11px] font-medium">
                          {entry.optionSelected}
                        </span>
                      </td>
                      <td className="py-2 text-[13px] text-text-secondary dark:text-dark-muted truncate max-w-[120px]">
                        <div className="flex items-center gap-1">
                          {entry.recordingLength > 0 && (
                            <Play className="w-3 h-3 text-[#48babb] flex-shrink-0" />
                          )}
                          <span className="truncate">{entry.result}</span>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>

            {callLog.length === 0 && (
              <div className="text-center py-8 text-text-muted text-small">
                Aucun appel enregistr\u00e9
              </div>
            )}
          </div>
        </div>

        {/* Menu Guide */}
        <div className="bg-white dark:bg-dark-card rounded-card border border-border-light dark:border-dark-border p-4">
          <h3 className="text-h3 text-text-primary dark:text-dark-text mb-3">Guide du Menu IVR</h3>
          <div className="space-y-1 text-[12px]">
            {[
              { key: '1', label: 'Suivre une r\u00e9paration' },
              { key: '2', label: 'D\u00e9poser une nouvelle machine' },
              { key: '3', label: 'Horaires et adresse' },
              { key: '4', label: 'Service \u00e0 domicile' },
              { key: '5', label: 'Parler avec un technicien' },
              { key: '*', label: 'R\u00e9p\u00e9ter le menu' },
              { key: '0', label: 'Retour au menu principal' },
              { key: '#', label: 'Confirmer / Continuer' },
            ].map(item => (
              <div key={item.key} className="flex items-center gap-3 py-1.5 border-b border-[#F3F4F6] dark:border-dark-border/50 last:border-0">
                <span className="w-6 h-6 rounded-full bg-[#2C2C2E] text-white text-[11px] font-bold flex items-center justify-center flex-shrink-0">
                  {item.key}
                </span>
                <span className="text-text-secondary dark:text-dark-muted">{item.label}</span>
              </div>
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
