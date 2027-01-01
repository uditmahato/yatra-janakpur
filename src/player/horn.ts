/** Two notes together make the thin "peep" of a small motorbike horn. */
const NOTES = [415, 520];
const VOLUME = 0.07;
const FADE_SECONDS = 0.02;

/** The horn, made in code. Browsers only allow sound after a key press or tap. */
export class Horn {
  private audio: AudioContext | null = null;
  private volume: GainNode | null = null;

  sound(on: boolean): void {
    if (on && !this.audio) this.build();
    if (!this.audio || !this.volume) return;
    if (on) void this.audio.resume();
    this.volume.gain.setTargetAtTime(on ? VOLUME : 0, this.audio.currentTime, FADE_SECONDS);
  }

  private build(): void {
    this.audio = new AudioContext();
    this.volume = this.audio.createGain();
    this.volume.gain.value = 0;

    const soften = this.audio.createBiquadFilter();
    soften.type = 'lowpass';
    soften.frequency.value = 2600;
    soften.connect(this.volume).connect(this.audio.destination);

    for (const note of NOTES) {
      const tone = this.audio.createOscillator();
      tone.type = 'square';
      tone.frequency.value = note;
      tone.connect(soften);
      tone.start();
    }
  }
}
