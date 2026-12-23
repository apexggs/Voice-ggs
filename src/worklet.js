// Voice GG's real-time voice engine (runs on the audio thread).
const N = 2048, HOP = 512, TAU = Math.PI * 2;

function fft(re, im, inv) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j |= bit;
    if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const a = (inv ? TAU : -TAU) / len, wr = Math.cos(a), wi = Math.sin(a), h = len >> 1;
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < h; k++) {
        const u = i + k, v = u + h;
        const tr = re[v] * cr - im[v] * ci, ti = re[v] * ci + im[v] * cr;
        re[v] = re[u] - tr; im[v] = im[u] - ti; re[u] += tr; im[u] += ti;
        const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr;
      }
    }
  }
}

// Phase-vocoder: independent pitch and formant ("body size") shifting, robot and whisper.
class Spectral {
  constructor() {
    this.win = Float32Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos(TAU * i / N));
    this.inBuf = new Float32Array(N); this.out = new Float32Array(N); this.ready = new Float32Array(HOP);
    this.fill = 0;
    this.re = new Float64Array(N); this.im = new Float64Array(N);
    const H = N / 2 + 1;
    for (const k of ['mag', 'frq', 'env', 'yr', 'yi', 'theta', 'next', 'last']) this[k] = new Float64Array(H);
    this.peaks = new Int32Array(H);
  }
  process(x, p) {
    this.inBuf[N - HOP + this.fill] = x;
    const y = this.ready[this.fill];
    if (++this.fill === HOP) { this.fill = 0; this.frame(p); this.inBuf.copyWithin(0, HOP); }
    return y;
  }
  frame(p) {
    const { re, im, mag, frq, env, win } = this, H = N / 2 + 1, expct = TAU * HOP / N, osamp = N / HOP;
    for (let i = 0; i < N; i++) { re[i] = this.inBuf[i] * win[i]; im[i] = 0; }
    fft(re, im, false);
    for (let k = 0; k < H; k++) {
      mag[k] = Math.hypot(re[k], im[k]);
      const ph = Math.atan2(im[k], re[k]);
      let d = ph - this.last[k] - k * expct; this.last[k] = ph;
      d -= TAU * Math.round(d / TAU);
      frq[k] = k + d * osamp / TAU;
    }
    // spectral envelope (vocal tract shape): moving average of the magnitudes
    const R = 8; let acc = 0, c = 0;
    for (let k = 0; k < Math.min(R, H); k++) { acc += mag[k]; c++; }
    for (let k = 0; k < H; k++) {
      if (k + R < H) { acc += mag[k + R]; c++; }
      if (k - R - 1 >= 0) { acc -= mag[k - R - 1]; c--; }
      env[k] = acc / c + 1e-9;
    }
    const yr = this.yr, yi = this.yi, peaks = this.peaks, theta = this.theta, next = this.next;
    yr.fill(0); yi.fill(0); next.fill(0);
    if (p.ratio === 1 && p.formant === 1 && !p.robot && !p.whisper) { theta.fill(0); }
    // Peak-locked shifting: move each spectral peak together with its neighbouring bins.
    let count = 0;
    for (let k = 2; k < H - 2; k++) {
      if (mag[k] > mag[k - 1] && mag[k] >= mag[k + 1] && mag[k] > mag[k - 2] && mag[k] >= mag[k + 2]) peaks[count++] = k;
    }
    for (let n = 0; n < count; n++) {
      const pk = peaks[n];
      const from = n ? ((peaks[n - 1] + pk) >> 1) + 1 : 0, to = n < count - 1 ? (pk + peaks[n + 1]) >> 1 : H - 1;
      const shift = Math.round(frq[pk] * p.ratio - frq[pk]);
      const dest = pk + shift;
      if (dest < 0 || dest >= H) continue;
      const th = (theta[pk] + (p.ratio - 1) * frq[pk] * expct) % TAU;
      for (let j = Math.max(0, pk - 2); j <= Math.min(H - 1, pk + 2); j++) next[j] = th;
      // keep the voice's own resonances (or move them, for a bigger or smaller voice)
      const s = dest / p.formant, a = Math.floor(s), f = s - a;
      const ev = a + 1 < H ? env[a] * (1 - f) + env[a + 1] * f : env[H - 1];
      const g = Math.min(6, ev / env[pk]), c = Math.cos(th) * g, d = Math.sin(th) * g;
      for (let k = from; k <= to; k++) {
        const t = k + shift;
        if (t < 0 || t >= H) continue;
        yr[t] += re[k] * c - im[k] * d; yi[t] += re[k] * d + im[k] * c;
      }
    }
    theta.set(next);
    for (let k = 0; k < H; k++) {
      if (p.robot) { re[k] = Math.hypot(yr[k], yi[k]); im[k] = 0; }
      else if (p.whisper) { const m = Math.hypot(yr[k], yi[k]), ph = Math.random() * TAU; re[k] = m * Math.cos(ph); im[k] = m * Math.sin(ph); }
      else { re[k] = yr[k]; im[k] = yi[k]; }
    }
    for (let k = H; k < N; k++) { re[k] = re[N - k]; im[k] = -im[N - k]; }
    im[0] = 0; im[N / 2] = 0;
    fft(re, im, true);
    const g = 1 / (N * 1.5); // Hann^2 overlap-add gain at 4x
    for (let i = 0; i < N; i++) {
      const s = p.robot ? (i + N / 2) % N : i; // centre the zero-phase pulse
      this.out[i] += re[s] * win[i] * g;
    }
    this.ready.set(this.out.subarray(0, HOP));
    this.out.copyWithin(0, HOP); this.out.fill(0, N - HOP);
  }
}

class Comb {
  constructor(n) { this.b = new Float32Array(n); this.i = 0; this.lp = 0; }
  run(x, fb) { const y = this.b[this.i]; this.lp = y * 0.7 + this.lp * 0.3; this.b[this.i] = x + this.lp * fb; this.i = (this.i + 1) % this.b.length; return y; }
}
class Allpass {
  constructor(n) { this.b = new Float32Array(n); this.i = 0; }
  run(x) { const d = this.b[this.i], y = d - x * 0.5; this.b[this.i] = x + d * 0.5; this.i = (this.i + 1) % this.b.length; return y; }
}

class VoiceProcessor extends AudioWorkletProcessor {
  constructor(opts) {
    super();
    this.p = opts.processorOptions.params;
    this.port.onmessage = (e) => { this.p = e.data; };
    const k = sampleRate / 44100;
    this.sp = new Spectral();
    this.combs = [1557, 1617, 1491, 1422].map((n) => new Comb(Math.round(n * k)));
    this.aps = [556, 441].map((n) => new Allpass(Math.round(n * k)));
    this.echo = new Float32Array(sampleRate); this.ei = 0;
    this.mod = new Float32Array(4096); this.mi = 0;
    this.envl = 0; this.gg = 1; this.t = 0; this.hold = 0; this.holdN = 0;
  }
  tap(delay) { // fractional read from the modulation delay line
    const L = this.mod.length;
    const pos = (this.mi - delay + L) % L, a = Math.floor(pos), f = pos - a;
    return this.mod[a] * (1 - f) + this.mod[(a + 1) % L] * f;
  }
  process(inputs, outputs) {
    const inp = inputs[0][0], out = outputs[0][0], p = this.p;
    const sp = { ratio: Math.pow(2, p.pitch / 12) / p.speed, formant: Math.pow(2, p.formant / 12), robot: p.robot, whisper: p.whisper };
    const thr = p.gate ? Math.pow(10, (-70 + p.gate * 0.45) / 20) : 0;
    const sr = sampleRate, eLen = this.echo.length, eDel = Math.floor(sr * p.echoTime);
    for (let i = 0; i < out.length; i++) {
      let x = inp ? inp[i] : 0;
      // noise gate
      this.envl = Math.max(Math.abs(x), this.envl * 0.999);
      this.gg += ((this.envl > thr ? 1 : 0) - this.gg) * 0.005;
      if (thr) x *= this.gg;
      let y = this.sp.process(x, sp);
      const t = this.t++ / sr;
      // vibrato and chorus
      this.mod[this.mi] = y;
      if (p.vib) y = this.tap(sr * 0.006 * (1 + p.vib / 100 * Math.sin(TAU * p.vibRate * t)));
      if (p.chorus) { const c = p.chorus / 100; y = y * (1 - c * 0.4) + c * 0.6 * this.tap(sr * (0.022 + 0.006 * Math.sin(TAU * 0.9 * t))); }
      this.mi = (this.mi + 1) % this.mod.length;
      if (p.ringMix) { const m = p.ringMix / 100; y = y * (1 - m) + y * Math.sin(TAU * p.ring * t) * m * 1.4; }
      if (p.trem) y *= 1 - (p.trem / 100) * (0.5 + 0.5 * Math.sin(TAU * p.tremRate * t));
      if (p.drive) { const d = 1 + p.drive / 6; y = Math.tanh(y * d) / Math.tanh(Math.min(d, 3)); }
      if (p.down > 1) { if (this.holdN++ >= p.down) { this.holdN = 0; this.hold = y; } y = this.hold; }
      if (p.crush) { const q = Math.pow(2, 12 - p.crush / 12); y = Math.round(y * q) / q; }
      if (p.noise) y += (Math.random() * 2 - 1) * p.noise / 100 * 0.08;
      // echo
      const d = this.echo[(this.ei - eDel + eLen) % eLen];
      this.echo[this.ei] = y + d * (p.echo / 100) * 0.7; this.ei = (this.ei + 1) % eLen;
      if (p.echo) y += d * (p.echo / 100);
      // reverb
      let r = 0; const fb = 0.7 + p.reverb / 100 * 0.22;
      for (const c of this.combs) r += c.run(y * 0.25, fb);
      for (const a of this.aps) r = a.run(r);
      if (p.reverb) y = y * (1 - p.reverb / 250) + r * (p.reverb / 100);
      out[i] = y;
    }
    for (let ch = 1; ch < outputs[0].length; ch++) outputs[0][ch].set(out);
    return true;
  }
}

class TapProcessor extends AudioWorkletProcessor {
  process(inputs) {
    const c = inputs[0][0];
    if (c) this.port.postMessage(c.slice(0));
    return true;
  }
}

registerProcessor('vgg-voice', VoiceProcessor);
registerProcessor('vgg-tap', TapProcessor);
