import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Send, Volume2, VolumeX, X } from 'lucide-react';
import { TerminalPalette } from '../types';
import { hasNativeMicPermission, requestNativeMicPermission } from '../lib/androidBridge';
import { TerminalButton } from './TerminalCard';

interface OmaracleOrbProps {
  palette: TerminalPalette;
  batteryText: string;
  networkText: string;
  gymWeeklyText: string;
  photoCount: number;
  onClose: () => void;
  onRunCommand: (cmd: string) => void;
  onQuickWater: () => void;
  onQuickFocus: (minutes: number) => void;
  onSearchPhotos: (query: string) => void;
}

interface OrbLog {
  id: string;
  heard: string;
  reply: string;
}

interface SpeechRecogInstance {
  lang: string;
  interimResults: boolean;
  continuous?: boolean;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((ev?: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

export const OmaracleOrb: React.FC<OmaracleOrbProps> = ({
  palette,
  batteryText,
  networkText,
  gymWeeklyText,
  photoCount,
  onClose,
  onRunCommand,
  onQuickWater,
  onQuickFocus,
  onSearchPhotos,
}) => {
  const [listening, setListening] = useState(false);
  const [speakReplies, setSpeakReplies] = useState(false);
  const [draft, setDraft] = useState('');
  const [status, setStatus] = useState('Ready · tap the orb or type a command');
  const [logs, setLogs] = useState<OrbLog[]>([]);

  const recogRef = useRef<SpeechRecogInstance | null>(null);
  const manualStopRef = useRef(false);
  const mountedRef = useRef(true);
  const retryTimerRef = useRef<number | null>(null);

  const teardownRecognizer = useCallback((abortInstance = true) => {
    if (retryTimerRef.current !== null) {
      window.clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
    const inst = recogRef.current;
    recogRef.current = null;
    if (inst) {
      inst.onresult = null;
      inst.onerror = null;
      inst.onend = null;
      try {
        if (abortInstance) inst.abort();
        else inst.stop();
      } catch {
        // Ignore recognizer stop errors
      }
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      manualStopRef.current = true;
      teardownRecognizer(true);
    };
  }, [teardownRecognizer]);

  const speak = useCallback(
    (text: string) => {
      if (!speakReplies || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.rate = 1.05;
        window.speechSynthesis.speak(u);
      } catch {
        // Ignore TTS failure
      }
    },
    [speakReplies]
  );

  const handleIntent = useCallback(
    (raw: string) => {
      const cleaned = raw.trim();
      if (!cleaned) return;
      const lower = cleaned.toLowerCase();
      let reply = '';

      if (lower.includes('water') || lower.includes('hydrate')) {
        onQuickWater();
        reply = 'Logged +1 cup of water in GymMane.';
      } else if (lower.match(/focus\s+(\d+)/)) {
        const mins = Math.min(180, Math.max(1, parseInt(lower.match(/focus\s+(\d+)/)![1], 10)));
        onQuickFocus(mins);
        reply = `Started a ${mins}-minute focus sprint.`;
      } else if (lower.includes('focus')) {
        onQuickFocus(25);
        reply = 'Started a 25-minute focus sprint.';
      } else if (lower.includes('battery') || lower.includes('status') || lower.includes('system')) {
        reply = `Battery ${batteryText}, network ${networkText}, workouts ${gymWeeklyText}, ${photoCount} private frames in Lumen.`;
      } else if (lower.startsWith('find photo ') || lower.startsWith('search photo ')) {
        const q = cleaned.replace(/^(find|search)\s+photo\s+/i, '').trim();
        onSearchPhotos(q);
        reply = `Searching Big Brother × Lumen for “${q}”.`;
        onClose();
      } else if (lower.includes('gym') || lower.includes('workout') || lower.includes('train')) {
        onRunCommand('gym');
        reply = 'Opening GymMane.';
        onClose();
      } else if (lower.includes('lumen') || lower.includes('gallery') || lower.includes('photo')) {
        onRunCommand('lumen');
        reply = 'Opening Big Brother × Lumen.';
        onClose();
      } else if (lower.includes('big brother') || lower.includes('receipt') || lower.includes('scan')) {
        onRunCommand(lower.includes('scan') ? 'big brother scan' : 'big brother');
        reply = 'Opening Big Brother capture.';
        onClose();
      } else if (lower.includes('vault')) {
        onRunCommand('lumen vault');
        reply = 'Opening Hidden Vault.';
        onClose();
      } else if (lower.includes('money') || lower.includes('budget') || lower.includes('expense')) {
        onRunCommand('money');
        reply = 'Opening Money ledger.';
        onClose();
      } else if (lower.includes('theme ')) {
        onRunCommand(cleaned);
        reply = `Applied ${cleaned}.`;
      } else if (lower.includes('face ')) {
        onRunCommand(cleaned);
        reply = `Switched home face.`;
      } else if (lower.includes('widget')) {
        onRunCommand('widgets');
        reply = 'Opening .owl Widget Store.';
        onClose();
      } else {
        onRunCommand(cleaned);
        reply = `Dispatched “${cleaned}”.`;
      }

      setStatus(reply);
      setLogs((prev) => [{ id: `orb-${Date.now()}`, heard: cleaned, reply }, ...prev].slice(0, 6));
      speak(reply);
      setDraft('');
    },
    [batteryText, gymWeeklyText, networkText, onClose, onQuickFocus, onQuickWater, onRunCommand, onSearchPhotos, photoCount, speak]
  );

  const startFreshRecognition = useCallback(() => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecogInstance;
      webkitSpeechRecognition?: new () => SpeechRecogInstance;
    };
    const SR = win.SpeechRecognition ?? win.webkitSpeechRecognition;
    if (!SR) {
      setListening(false);
      setStatus('Voice input is not supported in this WebView — type a command below.');
      return;
    }

    try {
      const recog = new SR();
      recog.lang = 'en-US';
      recog.interimResults = false;
      recog.continuous = false;
      manualStopRef.current = false;
      recogRef.current = recog;

      setListening(true);
      setStatus('Listening… tap again to stop');

      recog.onresult = (ev) => {
        if (!mountedRef.current) return;
        const transcript = ev.results?.[0]?.[0]?.transcript ?? '';
        if (transcript) handleIntent(transcript);
      };

      recog.onerror = (ev) => {
        if (recogRef.current === recog) {
          recog.onresult = null;
          recog.onerror = null;
          recog.onend = null;
          recogRef.current = null;
        }
        if (!mountedRef.current) return;
        setListening(false);
        const code = ev?.error ?? '';

        if (code === 'aborted' && manualStopRef.current) {
          manualStopRef.current = false;
          setStatus('Stopped · tap the orb to speak again');
          return;
        }
        manualStopRef.current = false;

        if (code === 'not-allowed' || code === 'service-not-allowed') {
          requestNativeMicPermission();
          setStatus('Microphone permission blocked — allow Mic in Android Settings → Apps → SHAMBO → Permissions.');
        } else if (code === 'no-speech') {
          setStatus('No speech detected — tap the orb to try again.');
        } else if (code === 'aborted') {
          setStatus('Mic reset — tap the orb to speak again.');
        } else if (code === 'audio-capture') {
          setStatus('Microphone busy — close other audio apps and tap to retry.');
        } else if (code === 'network') {
          setStatus('Speech recognition needs internet access — check connection or type below.');
        } else {
          setStatus(`Could not hear speech${code ? ` (${code})` : ''} — tap to retry or type below.`);
        }
      };

      recog.onend = () => {
        if (recogRef.current === recog) {
          recog.onresult = null;
          recog.onerror = null;
          recog.onend = null;
          recogRef.current = null;
        }
        if (!mountedRef.current) return;
        setListening(false);
        setStatus((prev) =>
          prev.startsWith('Listening') ? 'Ready · tap the orb to speak again' : prev
        );
      };

      recog.start();
    } catch {
      recogRef.current = null;
      setListening(false);
      setStatus('Mic is resetting — tap the orb again in a moment.');
    }
  }, [handleIntent]);

  const toggleListening = () => {
    // Graceful stop if currently listening (never leaves recognizer stuck in aborted state)
    if (listening || recogRef.current) {
      manualStopRef.current = true;
      teardownRecognizer(true);
      setListening(false);
      setStatus('Stopped · tap the orb to speak again');
      return;
    }

    const micGranted = hasNativeMicPermission();
    if (micGranted === false) {
      requestNativeMicPermission();
      setStatus('Allow microphone access in the Android popup, then tap the orb again.');
      return;
    }

    // Small reset tick so Android WebView always binds a clean SpeechRecognizer instance
    if (retryTimerRef.current !== null) window.clearTimeout(retryTimerRef.current);
    setStatus('Starting mic…');
    retryTimerRef.current = window.setTimeout(() => {
      retryTimerRef.current = null;
      if (mountedRef.current) startFreshRecognition();
    }, 110);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-md"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Omaracle Voice Orb"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex w-full max-w-md flex-col gap-4 border-2 p-5 shadow-2xl"
        style={{
          borderColor: palette.primary,
          backgroundColor: palette.panel,
          color: palette.text,
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="truncate font-mono text-xs font-bold tracking-[0.18em]" style={{ color: palette.primary }}>
              OMARACLE // LOCAL ORB
            </div>
            <div className="text-[11px]" style={{ color: palette.muted }}>
              Offline voice-command popup · tap to start/stop
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => setSpeakReplies((v) => !v)}
              title="Toggle spoken replies"
              className="cursor-pointer p-1.5 oma-hover"
              style={{ color: speakReplies ? palette.primary : palette.muted }}
            >
              {speakReplies ? <Volume2 size={15} /> : <VolumeX size={15} />}
            </button>
            <button type="button" onClick={onClose} className="cursor-pointer p-1.5 oma-hover" aria-label="Close Omaracle">
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Interactive Voice Orb */}
        <div className="flex flex-col items-center gap-3 py-2">
          <button
            type="button"
            onClick={toggleListening}
            aria-label={listening ? 'Tap to stop listening' : 'Tap to speak'}
            className="relative flex h-28 w-28 cursor-pointer items-center justify-center rounded-full border-2 transition-transform hover:scale-105 active:scale-95"
            style={{
              borderColor: palette.primary,
              background: `radial-gradient(circle at 35% 30%, ${palette.primary}55, ${palette.background} 72%)`,
              boxShadow: listening ? `0 0 36px ${palette.primary}88` : `0 0 18px ${palette.primary}33`,
            }}
          >
            <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full">
              <circle
                cx={50}
                cy={50}
                r={listening ? 46 : 42}
                fill="none"
                stroke={palette.secondary}
                strokeWidth={1.2}
                strokeDasharray="6 6"
                opacity={0.7}
                className={listening ? 'shambo-spin' : ''}
              />
            </svg>
            {listening ? (
              <MicOff size={28} style={{ color: palette.primary }} />
            ) : (
              <Mic size={28} style={{ color: palette.primary }} />
            )}
          </button>
          <div className="text-center font-mono text-xs" style={{ color: palette.secondary }}>
            {status}
          </div>
        </div>

        {/* Quick suggestions */}
        <div className="flex flex-wrap justify-center gap-1.5 font-mono text-[11px]">
          {['system status', 'add water', 'focus 25', 'open gym', 'open vault', 'theme lumon'].map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => handleIntent(chip)}
              className="cursor-pointer border px-2 py-1 oma-hover"
              style={{ borderColor: palette.line, color: palette.text }}
            >
              {chip}
            </button>
          ))}
        </div>

        {/* Text command input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleIntent(draft);
          }}
          className="flex gap-2"
        >
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Say or type: focus 25, add water, theme miasma..."
            className="min-w-0 flex-1 border px-3 py-2 font-mono text-xs outline-none"
            style={{ borderColor: palette.line, backgroundColor: palette.background, color: palette.text }}
          />
          <TerminalButton palette={palette} variant="primary" type="submit">
            <Send size={13} />
          </TerminalButton>
        </form>

        {logs.length > 0 && (
          <div className="flex max-h-32 flex-col gap-1.5 overflow-y-auto border-t pt-2 font-mono text-[11px]" style={{ borderColor: palette.line }}>
            {logs.map((l) => (
              <div key={l.id}>
                <span style={{ color: palette.muted }}>› {l.heard} — </span>
                <span style={{ color: palette.text }}>{l.reply}</span>
              </div>
            ))}
          </div>
        )}

        <div className="text-center text-[10px]" style={{ color: palette.muted }}>
          Tap orb to start or stop cleanly. If speech resets, tap again immediately—no need to close.
        </div>
      </div>
    </div>
  );
};
