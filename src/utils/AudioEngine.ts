import { Vibration } from 'react-native';

class AudioEngine {
  private enabled: boolean = true;

  setEnabled(val: boolean) {
    this.enabled = val;
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  playTap() {
    if (!this.enabled) return;
    try {
      Vibration.vibrate(15);
    } catch (e) {
      console.warn('Vibrate error:', e);
    }
  }

  playScore(multiplier: number = 1) {
    if (!this.enabled) return;
    try {
      Vibration.vibrate([0, 20, 40, 20]);
    } catch (e) {
      console.warn('Vibrate score error:', e);
    }
  }

  playOut() {
    if (!this.enabled) return;
    try {
      Vibration.vibrate(250);
    } catch (e) {
      console.warn('Vibrate out error:', e);
    }
  }

  playCheer() {
    if (!this.enabled) return;
    try {
      Vibration.vibrate([0, 40, 60, 40, 60, 40, 100, 80]);
    } catch (e) {
      console.warn('Vibrate cheer error:', e);
    }
  }
}

export const audio = new AudioEngine();
