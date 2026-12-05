import { melodies } from "./melodies.js";

const STORAGE_KEY = "magical-advent-muted-v1";

export class MusicPlayer {
  #context = null;
  #activeNodes = new Set();
  #activeAudio = null;
  #stopTimer = null;
  #muted = false;
  #onMuteChange;

  constructor(onMuteChange = () => {}) {
    this.#onMuteChange = onMuteChange;
    try {
      this.#muted = localStorage.getItem(STORAGE_KEY) === "true";
    } catch (error) {
      window.dispatchEvent(new CustomEvent("app-storage-error", { detail: error }));
    }
  }

  get muted() { return this.#muted; }
  getMelodyName(melodyId) { return melodies[melodyId]?.name ?? "a Christmas tune"; }

  async toggleMute() {
    this.#muted = !this.#muted;
    try {
      localStorage.setItem(STORAGE_KEY, String(this.#muted));
    } catch (error) {
      window.dispatchEvent(new CustomEvent("app-storage-error", { detail: error }));
    }
    if (this.#muted) this.stop();
    this.#onMuteChange(this.#muted);
  }

  async play(melodyId, { special = false } = {}) {
    this.stop();
    if (this.#muted) return;
    const melody = melodies[melodyId];
    if (!melody) throw new Error(`Unknown melody: ${melodyId}`);
    const audio = new Audio(melody.src);
    audio.preload = "none";
    audio.volume = 0.55;
    this.#activeAudio = audio;
    try {
      await audio.play();
    } catch (error) {
      if (this.#activeAudio !== audio) return;
      this.#activeAudio = null;
      throw error;
    }
    if (this.#activeAudio !== audio) return;
    this.#stopTimer = window.setTimeout(() => this.stop(), (special ? 25 : 20) * 1000);
  }

  chime() {
    if (this.#muted) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    this.#context ??= new AudioContext();
    if (this.#context.state === "suspended") this.#context.resume();
    const now = this.#context.currentTime;
    [880, 1174.66, 1567.98].forEach((frequency, index) => this.#scheduleBell(frequency, now + index * .12, .7, .07));
  }

  stop() {
    if (this.#stopTimer !== null) window.clearTimeout(this.#stopTimer);
    this.#stopTimer = null;
    if (this.#activeAudio) {
      const audio = this.#activeAudio;
      this.#activeAudio = null;
      audio.pause();
      try {
        audio.currentTime = 0;
      } catch (error) {
        if (error.name !== "InvalidStateError") throw error;
      }
    }
    const now = this.#context?.currentTime ?? 0;
    for (const node of this.#activeNodes) {
      try {
        node.gain.gain.cancelScheduledValues(now);
        node.gain.gain.setTargetAtTime(0, now, .035);
        node.oscillator.stop(now + .16);
      } catch (error) {
        if (error.name !== "InvalidStateError") throw error;
      }
    }
    this.#activeNodes.clear();
  }

  #scheduleBell(frequency, start, duration, volume) {
    const oscillator = this.#context.createOscillator();
    const gain = this.#context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + .025);
    gain.gain.exponentialRampToValueAtTime(.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(this.#context.destination);
    const node = { oscillator, gain };
    this.#activeNodes.add(node);
    oscillator.onended = () => this.#activeNodes.delete(node);
    oscillator.start(start);
    oscillator.stop(start + duration + .05);
  }
}

export { melodies };
