import { useEffect, useRef } from 'react';
import { Alert, AlertSeverity } from '../types';

interface UseAlertSoundOptions {
  enabled: boolean;
  criticalAlerts: Alert[];
  warningAlerts: Alert[];
}

/**
 * Custom hook for playing alert sounds using Web Audio API
 * Detects new alerts and plays appropriate tones
 */
export const useAlertSound = ({ enabled, criticalAlerts, warningAlerts }: UseAlertSoundOptions) => {
  const previousCriticalIds = useRef<Set<string>>(new Set());
  const previousWarningIds = useRef<Set<string>>(new Set());
  const audioContextRef = useRef<AudioContext | null>(null);
  const criticalSoundTimeoutRef = useRef<number | null>(null);

  // Initialize AudioContext on first use
  const getAudioContext = () => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    return audioContextRef.current;
  };

  // Play a tone at specified frequency and duration
  const playTone = (frequency: number, duration: number) => {
    if (!enabled) return;

    try {
      const context = getAudioContext();
      const oscillator = context.createOscillator();
      const gainNode = context.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(context.destination);

      oscillator.frequency.value = frequency;
      oscillator.type = 'sine';

      // Envelope for smoother sound
      gainNode.gain.setValueAtTime(0, context.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.3, context.currentTime + 0.01);
      gainNode.gain.exponentialRampToValueAtTime(0.01, context.currentTime + duration / 1000);

      oscillator.start(context.currentTime);
      oscillator.stop(context.currentTime + duration / 1000);
    } catch (error) {
      console.warn('Failed to play alert sound:', error);
    }
  };

  // Play critical alert sound (urgent beeping pattern)
  const playCriticalAlertSound = () => {
    // Stop any existing critical sound
    if (criticalSoundTimeoutRef.current) {
      clearTimeout(criticalSoundTimeoutRef.current);
    }

    let beepCount = 0;
    const maxBeeps = 6; // 3 seconds total (6 beeps * 500ms)

    const beep = () => {
      if (beepCount < maxBeeps && enabled) {
        playTone(880, 200); // 880Hz (A5 note), 200ms duration
        beepCount++;
        criticalSoundTimeoutRef.current = window.setTimeout(beep, 500);
      }
    };

    beep();
  };

  // Play warning alert sound (single gentle tone)
  const playWarningAlertSound = () => {
    playTone(440, 100); // 440Hz (A4 note), 100ms duration
  };

  // Detect new critical alerts
  useEffect(() => {
    if (!enabled) return;

    const currentCriticalIds = new Set(criticalAlerts.map(a => a.id));
    const newCriticalAlerts = criticalAlerts.filter(
      alert => !previousCriticalIds.current.has(alert.id)
    );

    if (newCriticalAlerts.length > 0) {
      playCriticalAlertSound();
    }

    previousCriticalIds.current = currentCriticalIds;
  }, [criticalAlerts, enabled]);

  // Detect new warning alerts
  useEffect(() => {
    if (!enabled) return;

    const currentWarningIds = new Set(warningAlerts.map(a => a.id));
    const newWarningAlerts = warningAlerts.filter(
      alert => !previousWarningIds.current.has(alert.id)
    );

    if (newWarningAlerts.length > 0) {
      playWarningAlertSound();
    }

    previousWarningIds.current = currentWarningIds;
  }, [warningAlerts, enabled]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (criticalSoundTimeoutRef.current) {
        clearTimeout(criticalSoundTimeoutRef.current);
      }
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
    };
  }, []);
};
