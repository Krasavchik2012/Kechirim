/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import glowingHeartsBg from './assets/images/glowing_hearts_background_1797423206618.jpg';

interface LetterConfig {
  recipient: string;
  sender: string;
  pin: string;
  showHint: boolean;
  letter: string;
  customPhoto?: string | null;
}

interface FloatingAmbientItem {
  id: number;
  kind: 'heart' | 'word';
  text?: 'Umida' | 'Shukur';
  size: number;
  left: string;
  color: string;
  duration: string;
  delay: string;
}

interface FallingItem {
  id: number;
  left: string;
  duration: string;
  delay: string;
  variant: 'heart-dark' | 'petal' | 'heart-pink' | 'star-gold';
}

const STORAGE_KEY = 'umida_letter_config_2012';

const PREVIOUS_DEFAULT_LETTERS = [
  `Azizim Umida,

Bilaman, men xato qildim. Va buni yozib oqlash emas, tuzatish istayman.

Xafa qilganim uchun, ranjitganim uchun — men kechir.

Sen mening eng to‘g‘ri qarorim, eng chiroyli odatimsan.`,
  `Azizim Umida,

Bilaman, men xato qildim. Va buni yozib oqlash emas, tuzatish istayman. Tuzatdim ham rasmni oldim.

Xafa qilganim uchun, ranjitganim uchun — men kechir.

Sen mening eng to‘g‘ri qarorim, eng chiroyli odatimsan.`,
];

const DEFAULT_CONFIG: LetterConfig = {
  recipient: 'Umida',
  sender: 'Shukurjon',
  pin: '2012',
  showHint: true,
  letter: `Azizim Umida,

Bilaman, men xato qildim. Va buni yozib oqlash emas, tuzatish istayman. Tuzatdim ham rasmni oldim.

Hayotim, oramizdagi bu sovuqlik meni qiynayapti. Ikkimiz ham xato qilishimiz mumkin, lekin men uchun eng muhimi — sening baxting va ko'ngling xotirjamligi. Keling, barcha xafagarchiliklarni unutaylik, men senga bunday holat boshqa takrorlanmasligiga va'da beraman. Sen menga juda keraksan.

Xafa qilganim uchun, ranjitganim uchun — men kechir.

Sen mening eng to‘g‘ri qarorim, eng chiroyli odatimsan.`,
  customPhoto: null,
};

const NO_LABELS = [
  'Ishonching komilmi?',
  "Yana bir o'ylab ko'r...",
  'Xafa qilma :(',
  'Baribir Ha bosasan ❤️',
];

function loadSavedConfig(): LetterConfig {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (PREVIOUS_DEFAULT_LETTERS.includes(parsed.letter)) {
        parsed.letter = DEFAULT_CONFIG.letter;
      }
      return { ...DEFAULT_CONFIG, ...parsed };
    }
  } catch {
    // Ignore storage errors
  }
  return { ...DEFAULT_CONFIG };
}

export default function App() {
  const [config, setConfig] = useState<LetterConfig>(loadSavedConfig);
  const [stage, setStage] = useState<1 | 2 | 3 | 4>(1);

  // Stage 1: PIN state
  const [enteredPin, setEnteredPin] = useState('');
  const [pinStatus, setPinStatus] = useState<'idle' | 'success' | 'error'>('idle');

  // Stage 3: Envelope state
  const [envelopeOpened, setEnvelopeOpened] = useState(false);
  const [letterRevealed, setLetterRevealed] = useState(false);

  // Stage 4: Confession state
  const [noClickCount, setNoClickCount] = useState(0);
  const [noOffset, setNoOffset] = useState({ x: 0, y: 0, scale: 1 });
  const [celebrating, setCelebrating] = useState(false);

  // Falling petals / celebration items
  const [fallingItems, setFallingItems] = useState<FallingItem[]>([]);

  // Settings modal state
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [draftRecipient, setDraftRecipient] = useState(config.recipient);
  const [draftSender, setDraftSender] = useState(config.sender);
  const [draftPin, setDraftPin] = useState(config.pin);
  const [draftShowHint, setDraftShowHint] = useState(config.showHint);
  const [draftLetter, setDraftLetter] = useState(config.letter);
  const [draftPhoto, setDraftPhoto] = useState<string | null>(config.customPhoto ?? null);
  const [settingsSavedToast, setSettingsSavedToast] = useState(false);

  const floatingItems = useMemo<FloatingAmbientItem[]>(() => {
    const heartColors = ['#ff5fa2', '#e879f9', '#c084fc', '#fb7185', '#f7d49e'];
    const wordColors = ['#fbcfe8', '#f5d0fe', '#fde68a', '#fda4af'];
    const items: FloatingAmbientItem[] = [];

    for (let i = 0; i < 18; i++) {
      items.push({
        id: i,
        kind: 'heart',
        size: Math.round(Math.random() * 12 + 14),
        left: `${Math.round(Math.random() * 92 + 4)}%`,
        color: heartColors[i % heartColors.length],
        duration: `${(Math.random() * 7 + 8).toFixed(1)}s`,
        delay: `${(Math.random() * 7).toFixed(1)}s`,
      });
    }

    for (let i = 0; i < 10; i++) {
      items.push({
        id: 100 + i,
        kind: 'word',
        text: i % 2 === 0 ? 'Umida' : 'Shukur',
        size: Math.round(Math.random() * 6 + 20),
        left: `${Math.round(Math.random() * 82 + 6)}%`,
        color: wordColors[i % wordColors.length],
        duration: `${(Math.random() * 7 + 9).toFixed(1)}s`,
        delay: `${(Math.random() * 8).toFixed(1)}s`,
      });
    }

    return items;
  }, []);

  const spawnFallingBurst = useCallback((type: 'roses' | 'celebration', count: number) => {
    const roseVariants: FallingItem['variant'][] = ['heart-dark', 'petal', 'heart-pink'];
    const celebrationVariants: FallingItem['variant'][] = [
      'heart-dark',
      'petal',
      'heart-pink',
      'star-gold',
    ];
    const pool = type === 'celebration' ? celebrationVariants : roseVariants;
    const baseId = Date.now() + Math.random();

    const items: FallingItem[] = Array.from({ length: count }, (_, idx) => ({
      id: baseId + idx,
      left: `${Math.random() * 96}vw`,
      duration: `${Math.random() * 2.2 + 2.4}s`,
      delay: `${Math.random() * 0.9}s`,
      variant: pool[Math.floor(Math.random() * pool.length)],
    }));

    setFallingItems((prev) => [...prev, ...items]);

    window.setTimeout(() => {
      const ids = new Set(items.map((item) => item.id));
      setFallingItems((prev) => prev.filter((item) => !ids.has(item.id)));
    }, 5600);
  }, []);

  const handleDigitPress = useCallback(
    (digit: string) => {
      if (stage !== 1 || pinStatus === 'success' || enteredPin.length >= 4) return;
      const nextPin = enteredPin + digit;
      setEnteredPin(nextPin);

      if (nextPin.length === 4) {
        if (nextPin === config.pin) {
          setPinStatus('success');
          spawnFallingBurst('roses', 42);
          window.setTimeout(() => {
            setStage(2);
            setPinStatus('idle');
          }, 950);
        } else {
          setPinStatus('error');
          window.setTimeout(() => {
            setEnteredPin('');
            setPinStatus('idle');
          }, 650);
        }
      }
    },
    [stage, pinStatus, enteredPin, config.pin, spawnFallingBurst]
  );

  // Keyboard support for PIN on Stage 1
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (stage === 1 && !settingsOpen) {
        if (/^[0-9]$/.test(e.key)) {
          handleDigitPress(e.key);
        } else if (e.key === 'Backspace' && pinStatus === 'idle') {
          setEnteredPin((prev) => prev.slice(0, -1));
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stage, settingsOpen, pinStatus, handleDigitPress]);

  const handleOpenEnvelope = () => {
    if (envelopeOpened) return;
    setEnvelopeOpened(true);
    window.setTimeout(() => {
      setLetterRevealed(true);
    }, 650);
  };

  const dodgeNoButton = () => {
    const nextCount = noClickCount + 1;
    setNoClickCount(nextCount);
    const maxX = Math.min(115, window.innerWidth * 0.28);
    const maxY = 55;
    const randX = (Math.random() * 2 - 1) * maxX;
    const randY = (Math.random() * 2 - 1) * maxY;
    const scale = Math.max(0.72, 1 - nextCount * 0.06);
    setNoOffset({ x: randX, y: randY, scale });
  };

  const handleYesClick = () => {
    spawnFallingBurst('celebration', 65);
    setCelebrating(true);
  };

  const handleReplay = () => {
    setEnteredPin('');
    setPinStatus('idle');
    setEnvelopeOpened(false);
    setLetterRevealed(false);
    setNoClickCount(0);
    setNoOffset({ x: 0, y: 0, scale: 1 });
    setCelebrating(false);
    setStage(1);
  };

  const openSettings = () => {
    setDraftRecipient(config.recipient);
    setDraftSender(config.sender);
    setDraftPin(config.pin);
    setDraftShowHint(config.showHint);
    setDraftLetter(config.letter);
    setDraftPhoto(config.customPhoto ?? null);
    setSettingsSavedToast(false);
    setSettingsOpen(true);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (typeof ev.target?.result === 'string') {
        setDraftPhoto(ev.target.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveSettings = () => {
    const cleanPin = draftPin.replace(/\D/g, '').slice(0, 4);
    const updated: LetterConfig = {
      recipient: draftRecipient.trim() || 'Umida',
      sender: draftSender.trim() || 'Shukurjon',
      pin: cleanPin.length === 4 ? cleanPin : '2012',
      showHint: draftShowHint,
      letter: draftLetter.trim() || DEFAULT_CONFIG.letter,
      customPhoto: draftPhoto,
    };

    setConfig(updated);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage errors
    }

    setEnteredPin('');
    setPinStatus('idle');
    setSettingsSavedToast(true);
    window.setTimeout(() => {
      setSettingsSavedToast(false);
      setSettingsOpen(false);
    }, 750);
  };

  const handleResetSettings = () => {
    const resetConfig = { ...DEFAULT_CONFIG };
    setConfig(resetConfig);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    setEnteredPin('');
    setPinStatus('idle');
    setSettingsOpen(false);
  };

  const yesScale = Math.min(1.22, 1 + noClickCount * 0.05);
  const noButtonText =
    noClickCount === 0
      ? "Yo'q"
      : NO_LABELS[Math.min(noClickCount - 1, NO_LABELS.length - 1)];

  return (
    <div className="relative min-h-dvh w-full flex flex-col items-center justify-center overflow-x-hidden">
      {/* Enhanced Glowing Hearts Background */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        <img
          src={glowingHeartsBg}
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center scale-105"
        />
        <div className="absolute inset-0 bg-[#0b0418]/45" />
      </div>

      {/* Floating hearts and "Umida" / "Shukur" words */}
      <div className="fixed inset-0 pointer-events-none z-[1] overflow-hidden">
        {floatingItems.map((item) => (
          <div
            key={item.id}
            className="floating-ambient"
            style={{
              left: item.left,
              animationDuration: item.duration,
              animationDelay: item.delay,
            }}
          >
            {item.kind === 'heart' ? (
              <svg
                width={item.size}
                height={item.size}
                viewBox="0 0 24 24"
                style={{ filter: `drop-shadow(0 0 8px ${item.color})` }}
              >
                <path
                  d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
                  fill={item.color}
                />
              </svg>
            ) : (
              <span
                className="font-handwriting font-semibold tracking-wide whitespace-nowrap select-none"
                style={{
                  fontSize: `${item.size}px`,
                  color: item.color,
                  textShadow: `0 0 14px ${item.color}`,
                }}
              >
                {item.text}
              </span>
            )}
          </div>
        ))}
      </div>

      {/* Falling rose petals & celebration confetti */}
      {fallingItems.map((item) => (
        <div
          key={item.id}
          className="falling-item"
          style={{
            left: item.left,
            animationDuration: item.duration,
            animationDelay: item.delay,
          }}
        >
          {item.variant === 'heart-dark' && (
            <svg width="24" height="24" viewBox="0 0 24 24">
              <path
                d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
                fill="#d92648"
              />
            </svg>
          )}
          {item.variant === 'petal' && (
            <svg width="20" height="20" viewBox="0 0 24 24">
              <path d="M12 2C7 6 5 11 8 16c2 3 6 4 9 1 3-3 2-9-5-15z" fill="#f25c78" />
            </svg>
          )}
          {item.variant === 'heart-pink' && (
            <svg width="22" height="22" viewBox="0 0 24 24">
              <path
                d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
                fill="#ff8fa3"
              />
            </svg>
          )}
          {item.variant === 'star-gold' && (
            <svg width="18" height="18" viewBox="0 0 24 24">
              <path
                d="M12 2l2.4 7.4h7.6l-6 4.6 2.3 7-6.3-4.6-6.3 4.6 2.3-7-6-4.6h7.6z"
                fill="#e5a95c"
              />
            </svg>
          )}
        </div>
      ))}

      {/* Top 4-Step Progress Bar */}
      <header className="fixed top-5 left-0 right-0 z-30 flex justify-center items-center gap-2.5 px-4">
        {[1, 2, 3, 4].map((stepNum) => {
          let cls = 'h-1.5 w-4 rounded-full bg-white/20 transition-all duration-300';
          if (stepNum === stage) {
            cls =
              'h-1.5 w-7 rounded-full bg-[#e5a95c] transition-all duration-300 shadow-[0_0_8px_rgba(229,169,92,0.6)]';
          } else if (stepNum < stage) {
            cls = 'h-1.5 w-4 rounded-full bg-[#e5a95c]/60 transition-all duration-300';
          }
          return <div key={stepNum} className={cls} />;
        })}
      </header>

      {/* ==================== STAGE 1: PIN LOCK SCREEN ==================== */}
      {stage === 1 && (
        <section className="stage-enter relative z-10 w-full max-w-[440px] p-5 flex flex-col items-center text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#e5a95c]/15 border border-[#e5a95c]/30 flex items-center justify-center mb-4 shadow-[0_0_25px_rgba(229,169,92,0.22)]">
            <svg
              className="w-6 h-6 text-[#e5a95c]"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
            >
              <rect x="4" y="11" width="16" height="10" rx="3" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
              <path
                d="M12 15.2c-.6-.7-1.7-.7-2.2 0-.5.6-.3 1.5.4 2.1L12 18.8l1.8-1.5c.7-.6.9-1.5.4-2.1-.5-.7-1.6-.7-2.2 0z"
                fill="#e5a95c"
                stroke="none"
              />
            </svg>
          </div>

          <p className="text-[11px] uppercase tracking-[0.26em] text-[#e5a95c] font-semibold mb-1.5">
            {config.recipient.toUpperCase()} UCHUN
          </p>
          <h1 className="font-serif-elegant text-3xl sm:text-4xl font-semibold text-[#fdf8f2] mb-2">
            Bu maktub qulflangan
          </h1>
          <p className="text-xs sm:text-sm text-[#fdf8f2]/70 max-w-[270px] leading-relaxed mb-5">
            Ochish uchun faqat ikkimiz biladigan maxfiy kodni ter.
          </p>

          {/* 4 PIN Dots */}
          <div
            className={`flex items-center justify-center gap-3.5 mb-2 ${
              pinStatus === 'error' ? 'shake' : ''
            }`}
          >
            {[0, 1, 2, 3].map((idx) => {
              const filled = idx < enteredPin.length;
              return (
                <span
                  key={idx}
                  className={`w-3 h-3 rounded-full border border-[#e5a95c]/60 transition-all duration-200 ${
                    filled
                      ? 'bg-[#e5a95c] scale-125 shadow-[0_0_10px_#e5a95c]'
                      : 'bg-transparent'
                  }`}
                />
              );
            })}
          </div>

          {/* Hint / Status Text */}
          <p className="text-[11px] text-[#e5a95c]/80 h-5 mb-4 tracking-wide">
            {pinStatus === 'success' ? (
              <span className="text-emerald-400">Ochildi ❤️</span>
            ) : pinStatus === 'error' ? (
              <span className="text-rose-400">Kod noto‘g‘ri, qayta urinib ko‘r</span>
            ) : config.showHint ? (
              "Maslahat: Tug'ilgan yilimiz"
            ) : (
              '4 xonali maxfiy kodni kiriting'
            )}
          </p>

          {/* 3x3 Keypad */}
          <div className="grid grid-cols-3 gap-3.5 sm:gap-4 mb-5">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                className="pin-btn"
                onClick={() => handleDigitPress(digit)}
              >
                {digit}
              </button>
            ))}
            <button
              type="button"
              className="pin-btn !text-xs !font-sans text-white/60"
              title="Tozalash"
              onClick={() => pinStatus === 'idle' && setEnteredPin('')}
            >
              C
            </button>
            <button
              type="button"
              className="pin-btn"
              onClick={() => handleDigitPress('0')}
            >
              0
            </button>
            <button
              type="button"
              className="pin-btn !text-sm !font-sans text-white/60"
              title="O'chirish"
              onClick={() =>
                pinStatus === 'idle' && setEnteredPin((prev) => prev.slice(0, -1))
              }
            >
              ⌫
            </button>
          </div>

          <span className="text-[10px] uppercase tracking-[0.22em] text-white/30">
            ONLINE TAKLIFNOMA
          </span>
        </section>
      )}

      {/* ==================== STAGE 2: MEMORY POLAROID CARD ==================== */}
      {stage === 2 && (
        <section className="stage-enter relative z-10 w-full max-w-[440px] p-5 flex flex-col items-center text-center">
          <div className="polaroid-card mb-6">
            <p className="text-[10px] uppercase tracking-[0.22em] text-[#9b6b43] font-semibold mb-2">
              BIZNING XOTIRALARIMIZ
            </p>
            <p className="font-serif-elegant italic text-lg sm:text-xl text-[#2c181d] leading-snug mb-4">
              &ldquo;Sen bilan har lahza — omonat emas, abadiy...&rdquo;
            </p>

            <div className="w-full aspect-[4/5] rounded-lg bg-[#f3e6d8] border border-[#e3cdb7] flex items-center justify-center overflow-hidden relative">
              <img
                src={
                  config.customPhoto ||
                  `${import.meta.env.BASE_URL}assets/aistudio/Screenshot_20261216_140122_Snapchat_92e1aae4.jpg`
                }
                alt="Bizning xotiralarimiz"
                className="w-full h-full object-cover object-top"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => setStage(3)}
            className="btn-outline-gold flex items-center gap-2 mb-5"
          >
            <span>Yana bir narsa bor</span>
            <span>→</span>
          </button>

          <span className="text-[10px] uppercase tracking-[0.22em] text-white/30">
            ONLINE TAKLIFNOMA
          </span>
        </section>
      )}

      {/* ==================== STAGE 3: INTERACTIVE WAX-SEALED ENVELOPE ==================== */}
      {stage === 3 && (
        <section className="stage-enter relative z-10 w-full max-w-[440px] p-5 flex flex-col items-center text-center">
          {!letterRevealed && (
            <>
              <p
                className={`text-[11px] uppercase tracking-[0.25em] text-[#e5a95c] font-semibold mb-4 ${
                  envelopeOpened ? '' : 'animate-pulse'
                }`}
              >
                {envelopeOpened ? 'MAKTUB OCHILDI...' : 'KONVERTNI OCHISH UCHUN BOS'}
              </p>

              <div
                onClick={handleOpenEnvelope}
                className={`envelope-wrapper ${envelopeOpened ? 'opened' : ''}`}
                title="Konvertni ochish uchun bosing"
              >
                <div className="envelope-body">
                  <div className="envelope-flap" />
                  <div className="envelope-pocket" />
                  <span className="font-handwriting text-xl text-[#5a3b32] absolute bottom-5 left-6 z-10 opacity-85">
                    Sen uchun...
                  </span>
                </div>
                <div className="wax-seal">
                  <span className="font-serif-elegant text-2xl font-bold text-[#ffd6dc] drop-shadow">
                    !
                  </span>
                </div>
              </div>
            </>
          )}

          {letterRevealed && (
            <>
              <div className="letter-paper mt-8 mb-5 max-h-[64dvh] overflow-y-auto">
                <div className="flex justify-between items-center border-b border-[#e5a95c]/25 pb-2 mb-3">
                  <span className="text-[10px] uppercase tracking-[0.2em] text-[#9b6b43] font-semibold">
                    Shaxsiy maktub
                  </span>
                  <span className="text-xs text-[#c92a42]">♥</span>
                </div>

                <div className="font-handwriting text-[20px] sm:text-[22px] leading-[1.35] text-[#261419] space-y-3 whitespace-pre-line">
                  {config.letter}
                </div>

                <p className="font-handwriting text-2xl font-bold text-[#8c2336] text-right mt-4">
                  — {config.sender}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setStage(4)}
                className="btn-gold mb-4"
              >
                Kechiraman ❤️
              </button>
            </>
          )}

          <span className="text-[10px] uppercase tracking-[0.22em] text-white/30 mt-2">
            ONLINE TAKLIFNOMA
          </span>
        </section>
      )}

      {/* ==================== STAGE 4: FINAL CONFESSION & PLAYFUL "NO" ==================== */}
      {stage === 4 && (
        <section className="stage-enter relative z-10 w-full max-w-[440px] p-5 flex flex-col items-center text-center">
          {!celebrating ? (
            <div className="flex flex-col items-center w-full">
              <p className="text-[11px] uppercase tracking-[0.25em] text-[#e5a95c] font-semibold mb-2">
                KECHIRGANING UCHUN RAHMAT
              </p>
              <h2 className="font-serif-elegant text-4xl sm:text-5xl font-bold gold-gradient-text tracking-tight leading-tight mb-3">
                Meni sevasanmi?
              </h2>
              <p className="font-serif-elegant italic text-base sm:text-lg text-[#fdf8f2]/80 mb-7">
                Xayollarimdan isming bir zum ham ketmaydi...
              </p>

              <div className="relative flex items-center justify-center gap-4 w-full min-h-[110px]">
                <button
                  type="button"
                  onClick={handleYesClick}
                  style={{ transform: `scale(${yesScale})` }}
                  className="btn-gold text-base px-8 py-3 z-20"
                >
                  Ha ❤️
                </button>
                <button
                  type="button"
                  onMouseEnter={dodgeNoButton}
                  onClick={(e) => {
                    e.preventDefault();
                    dodgeNoButton();
                  }}
                  onTouchStart={(e) => {
                    e.preventDefault();
                    dodgeNoButton();
                  }}
                  style={{
                    transform: `translate(${noOffset.x}px, ${noOffset.y}px) scale(${noOffset.scale})`,
                  }}
                  className="no-btn-transition px-6 py-3 rounded-full bg-white/10 border border-white/15 text-white/75 text-sm font-medium hover:bg-white/15 z-10 cursor-pointer"
                >
                  {noButtonText}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center text-center py-6">
              <div className="w-16 h-16 rounded-full bg-[#e63956]/20 border border-[#e63956]/40 flex items-center justify-center mb-4 shadow-[0_0_35px_rgba(230,57,86,0.45)] animate-bounce">
                <span className="text-3xl">❤️</span>
              </div>
              <h2 className="font-serif-elegant text-5xl font-bold gold-gradient-text mb-3">
                Men ham seni sevaman ❤️
              </h2>
              <p className="font-serif-elegant italic text-xl text-[#fdf8f2]/90 max-w-[290px] leading-relaxed mb-5">
                Endi hamma narsa yanada go&apos;zal bo&apos;ladi...
              </p>
              <div className="px-5 py-2.5 rounded-full bg-[#e5a95c]/15 border border-[#e5a95c]/40 text-[#f7d49e] font-serif-elegant text-lg tracking-wide">
                <span>
                  {config.sender} ♾️ {config.recipient}
                </span>
              </div>

              <button
                type="button"
                onClick={handleReplay}
                className="mt-8 text-xs text-white/45 hover:text-[#e5a95c] underline underline-offset-4 transition cursor-pointer"
              >
                Qaytadan ko‘rish
              </button>
            </div>
          )}

          <span className="text-[10px] uppercase tracking-[0.22em] text-white/30 mt-6">
            ONLINE TAKLIFNOMA
          </span>
        </section>
      )}

      {/* ==================== DISCREET CUSTOMIZE BUTTON ==================== */}
      <button
        type="button"
        onClick={openSettings}
        title="Maktubni tahrirlash"
        className="fixed bottom-4 right-4 z-40 w-9 h-9 rounded-full bg-white/5 hover:bg-white/15 border border-white/10 flex items-center justify-center text-white/40 hover:text-[#e5a95c] transition cursor-pointer"
      >
        <svg
          className="w-4 h-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="M12 20h9" />
          <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
        </svg>
      </button>

      {/* ==================== CUSTOMIZATION MODAL ==================== */}
      {settingsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-[#1e0710] border border-[#e5a95c]/30 rounded-2xl w-full max-w-md p-5 text-[#fdf8f2] shadow-2xl max-h-[90dvh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-white/10 pb-3 mb-4">
              <h3 className="font-serif-elegant text-2xl font-semibold text-[#e5a95c]">
                Maktubni moslash
              </h3>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="text-white/60 hover:text-white text-xl px-2 cursor-pointer"
              >
                &times;
              </button>
            </div>

            <div className="space-y-3.5 text-left text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-white/70 mb-1">Qizning ismi</label>
                  <input
                    type="text"
                    value={draftRecipient}
                    onChange={(e) => setDraftRecipient(e.target.value)}
                    className="w-full rounded-lg bg-white/5 border border-white/15 px-3 py-2 text-white focus:outline-none focus:border-[#e5a95c]"
                  />
                </div>
                <div>
                  <label className="block text-white/70 mb-1">Sizning ismingiz</label>
                  <input
                    type="text"
                    value={draftSender}
                    onChange={(e) => setDraftSender(e.target.value)}
                    className="w-full rounded-lg bg-white/5 border border-white/15 px-3 py-2 text-white focus:outline-none focus:border-[#e5a95c]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-white/70 mb-1">Maxfiy PIN (4 raqam)</label>
                  <input
                    type="text"
                    maxLength={4}
                    value={draftPin}
                    onChange={(e) =>
                      setDraftPin(e.target.value.replace(/\D/g, '').slice(0, 4))
                    }
                    className="w-full rounded-lg bg-white/5 border border-white/15 px-3 py-2 text-white tracking-widest focus:outline-none focus:border-[#e5a95c]"
                  />
                </div>
                <div className="flex items-end">
                  <label className="flex items-center gap-2 cursor-pointer text-white/80 pb-2">
                    <input
                      type="checkbox"
                      checked={draftShowHint}
                      onChange={(e) => setDraftShowHint(e.target.checked)}
                      className="accent-[#e5a95c]"
                    />
                    <span>&quot;Tug&apos;ilgan yilimiz&quot; maslahati</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-white/70 mb-1">
                  Xotira kartochkasi rasmi (ixtiyoriy)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="w-full text-xs text-white/70 file:mr-3 file:py-1.5 file:px-3 file:rounded-full file:border-0 file:bg-[#e5a95c]/20 file:text-[#e5a95c] hover:file:bg-[#e5a95c]/30"
                />
              </div>

              <div>
                <label className="block text-white/70 mb-1">
                  Konvert ichidagi maktub matni
                </label>
                <textarea
                  rows={6}
                  value={draftLetter}
                  onChange={(e) => setDraftLetter(e.target.value)}
                  className="w-full rounded-lg bg-white/5 border border-white/15 p-3 text-white text-sm leading-relaxed focus:outline-none focus:border-[#e5a95c]"
                />
              </div>

              {settingsSavedToast && (
                <div className="text-center text-emerald-400 text-xs py-1">
                  O‘zgarishlar saqlandi!
                </div>
              )}

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleSaveSettings}
                  className="btn-gold flex-1 py-2.5 text-sm"
                >
                  Saqlash va Qo‘llash
                </button>
                <button
                  type="button"
                  onClick={handleResetSettings}
                  className="btn-outline-gold py-2.5 px-4 text-xs"
                >
                  Asliga qaytarish
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
