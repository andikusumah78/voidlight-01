// VOIDLIGHT — the survey log. One job: keep what was found, in order,
// with the mission clock on each line. The HUD shows the last five.
export class Log {
  constructor() {
    this.entries = [];
  }
  add(text, clock) {
    this.entries.push({ text, clock });
    if (this.entries.length > 40) this.entries.shift();
  }
  last(n) {
    return this.entries.slice(-n);
  }
  static fmtClock(seconds) {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
}
