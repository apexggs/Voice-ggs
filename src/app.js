const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const api = window.vgg || null; // desktop features (absent in a normal browser)

// ---------- saved settings ----------
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage full */ } };
const cfg = { toggles: [true, true, false, false], mic: '', out: '', rate: 48000, format: 'MP3', level: 100, voice: 'Robot', ...load('cfg', {}) };
let custom = load('myVoices', []);
const saveCfg = () => store('cfg', cfg);
const allVoices = () => [...VOICES, ...custom];
const clone = (o) => JSON.parse(JSON.stringify(o));

const state = { params: null, voice: cfg.voice, tab: 'All', query: '', mode: 'Changed', audio: null, rate: 48000, live: null, rec: null, player: null };

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 4500);
}

// ---------- icons ----------
const ICONS = [
  'M18 22h24v20H18zM30 22v-8M25 31h.1M35 31h.1M25 37h10',
  'M30 22a12 12 0 1 0 .1 0M19 24l-3-10 10 5M41 24l3-10-10 5M25 37q5 4 10 0',
  'M16 16l8 7h12l8-7-2 16q-2 14-12 14T18 32zM24 31l4 2M36 31l-4 2',
  'M30 14c-12 0-18 8-16 16 3 10 12 17 16 17s13-7 16-17c2-8-4-16-16-16zM22 29l5 4M38 29l-5 4',
  'M18 46V28a12 12 0 0 1 24 0v18l-6-4-6 4-6-4zM26 29h.1M34 29h.1',
  'M16 26v8M23 20v20M30 14v32M37 20v20M44 26v8',
  'M30 18a14 14 0 1 0 .1 0M30 18q-2-7 5-7M25 30h.1M35 30h.1M26 38q4 3 8 0',
  'M14 44a16 16 0 0 1 32 0M21 44a9 9 0 0 1 18 0M28 44h4',
  'M16 26h28v18H16zM20 26l18-12M24 35h.1M33 32h6M33 38h6',
  'M30 14v32M18 28l12-14 12 14',
  'M30 14a11 13 0 1 0 .1 0M30 40q-6 5 0 10',
  'M14 24q8-8 16 0t16 0M14 36q8-8 16 0t16 0'
];
const NAMED = { Normal: 5, Robot: 0, Chipmunk: 1, Monster: 2, Alien: 3, Ghost: 4, Deep: 5, Baby: 6, Cave: 7, Radio: 8, Giant: 9, Helium: 10, Underwater: 11 };
const SHADES = ['#E5E5E5', '#C4C4C4', '#A8A8A8', '#FFFFFF', '#F2F2F2', '#DADADA', '#B8B8B8', '#CECECE', '#BDBDBD'];
function icon(name, size) {
  const n = Math.max(0, allVoices().findIndex((v) => v.name === name));
  const i = NAMED[name] ?? n % ICONS.length;
  return `<svg width="${size}" height="${size}" viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="30" fill="${SHADES[n % SHADES.length]}"/><path d="${ICONS[i]}" fill="none" stroke="#000" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

// ---------- voice selection ----------
function paramsFor(name) {
  const v = allVoices().find((x) => x.name === name) || VOICES[0];
  const k = cfg.level / 100, out = clone(BASE_PARAMS);
  for (const key in out) {
    const a = out[key], b = v.params[key];
    if (typeof a === 'boolean') out[key] = b && k > 0;
    else if (Array.isArray(a)) out[key] = a.map((x, i) => x + (b[i] - x) * k);
    else if (['echoTime', 'vibRate', 'tremRate', 'ring'].includes(key)) out[key] = b;
    else if (key === 'hp') out[key] = b * k;
    else if (key === 'lp') out[key] = b ? 20000 + (b - 20000) * k : 0;
    else out[key] = a + (b - a) * k;
  }
  if (out.down < 1) out.down = 1;
  return out;
}

function changed() { // parameters moved: update whatever is playing
  state.live?.chain.update(state.params);
  if (state.player) { stopPlay(); clearTimeout(changed.t); changed.t = setTimeout(play, 250); }
}

function choose(name) {
  state.voice = cfg.voice = name; saveCfg();
  state.params = paramsFor(name);
  renderVoices(); renderStudio(); changed();
}

// ---------- navigation ----------
function go(id) {
  $$('section').forEach((s) => { s.hidden = s.id !== id; });
  $$('nav button').forEach((b) => b.classList.toggle('on', b.dataset.go === id));
  $('main').scrollTop = 0;
  if (id === 'studio') drawWave();
}

// ---------- effects and home ----------
function voiceButton(v, size, then) {
  const b = document.createElement('button');
  b.className = 'voice' + (v.name === state.voice ? ' sel' : '');
  b.innerHTML = icon(v.name, size) + '<span></span>';
  b.lastChild.textContent = v.name;
  b.onclick = () => { choose(v.name); then?.(); };
  return b;
}

function chips(el, list, current, pick) {
  el.replaceChildren(...list.map((label) => {
    const b = document.createElement('button');
    b.textContent = label; b.className = label === current ? 'on' : '';
    b.onclick = () => pick(label);
    return b;
  }));
}

function renderVoices() {
  const q = state.query.toLowerCase();
  const tabs = ['All', 'Fun', 'Scary', 'People', ...(custom.length ? ['Mine'] : [])];
  chips($('#tabs'), tabs, state.tab, (t) => { state.tab = t; renderVoices(); });
  const list = allVoices().filter((v) => (state.tab === 'All' || v.cat === state.tab) && v.name.toLowerCase().includes(q));
  $('#voices').replaceChildren(...list.map((v) => voiceButton(v, 60)));
  $('#count').textContent = `${list.length} voices`;
  $('#applyBtn').textContent = `Apply ${state.voice}`;
  $('#popular').replaceChildren(...['Robot', 'Chipmunk', 'Monster'].map((n) => voiceButton(VOICES.find((v) => v.name === n), 56, () => go('studio'))));
}

// ---------- studio ----------
const SLIDERS = [
  ['pitch', 'Pitch', -12, 12, ''], ['formant', 'Voice size', -12, 12, ''], ['deep', 'Deep', 0, 100, '%'],
  ['speed', 'Speed (recordings)', 50, 200, '%'], ['echo', 'Echo', 0, 100, '%'], ['reverb', 'Reverb', 0, 100, '%'],
  ['gate', 'Noise gate', 0, 100, '%'], ['noise', 'Added noise', 0, 100, '%']
];
const PRESETS = ['Robot', 'Deep', 'Cave', 'Helium', 'Normal'];

function renderStudio() {
  const p = state.params;
  $('#avatar').innerHTML = icon(state.voice, 140);
  $('#voiceName').textContent = `${state.voice} voice`;
  for (const [key] of SLIDERS) {
    const val = Math.round(key === 'speed' ? p.speed * 100 : p[key]);
    $(`#s-${key}`).value = val; $(`#v-${key}`).textContent = val + (SLIDERS.find((s) => s[0] === key)[4]);
  }
  p.eq.forEach((g, i) => { $(`#eq${i}`).value = g; });
  chips($('#presets'), PRESETS, state.voice, choose);
  chips($('#compare'), ['Original', 'Changed'], state.mode, (m) => { state.mode = m; renderStudio(); changed(); });
  chips($('#formats'), ['MP3', 'WAV', 'M4A'], cfg.format, (f) => { cfg.format = f; saveCfg(); renderStudio(); });
  $('#fmtLabel').textContent = cfg.format;
}

function buildSliders() {
  $('#sliders').innerHTML = SLIDERS.map(([k, label, min, max]) => `<label class="slider"><span><span>${label}</span><span id="v-${k}"></span></span><input id="s-${k}" type="range" min="${min}" max="${max}"></label>`).join('');
  for (const [k, , , , unit] of SLIDERS) {
    $(`#s-${k}`).oninput = (e) => { $(`#v-${k}`).textContent = e.target.value + unit; };
    $(`#s-${k}`).onchange = (e) => { state.params[k] = k === 'speed' ? e.target.value / 100 : +e.target.value; changed(); };
  }
  $('#eq').innerHTML = ['60', '250', '1k', '4k', '12k'].map((l, i) => `<label><input id="eq${i}" type="range" min="-12" max="12" aria-label="${l} band"><span>${l}</span></label>`).join('');
  [0, 1, 2, 3, 4].forEach((i) => { $(`#eq${i}`).oninput = (e) => { state.params.eq[i] = +e.target.value; state.live?.chain.update(state.params); }; $(`#eq${i}`).onchange = changed; });
}

function saveMyVoice() {
  let n = custom.length + 1;
  while (allVoices().some((v) => v.name === `My voice ${n}`)) n++;
  custom.push({ name: `My voice ${n}`, cat: 'Mine', params: clone(state.params) });
  store('myVoices', custom);
  cfg.level = 100; $('#level').value = 100; $('#levelV').textContent = '100%';
  choose(`My voice ${n}`);
  toast(`Saved as "My voice ${n}" (Effects > Mine)`);
}

// ---------- audio devices ----------
function micConstraints() {
  const clean = cfg.toggles[1];
  return { audio: { deviceId: cfg.mic ? { exact: cfg.mic } : undefined, echoCancellation: clean, noiseSuppression: clean, autoGainControl: clean, channelCount: 1 } };
}
async function openMic() {
  try { return await navigator.mediaDevices.getUserMedia(micConstraints()); }
  catch (e) {
    if (e.name === 'OverconstrainedError') { cfg.mic = ''; saveCfg(); return navigator.mediaDevices.getUserMedia(micConstraints()); }
    throw new Error('Cannot open the microphone. Check Windows Settings > Privacy > Microphone.');
  }
}
async function setOutput(ctx) {
  if (cfg.out && ctx.setSinkId) await ctx.setSinkId(cfg.out).catch(() => toast('That output device is not available.'));
}

async function refreshDevices() {
  const list = await navigator.mediaDevices.enumerateDevices();
  const fill = (sel, kind, value) => {
    const items = list.filter((d) => d.kind === kind && d.deviceId !== 'default' && d.deviceId !== 'communications');
    sel.replaceChildren(new Option('System default', ''), ...items.map((d, i) => new Option(d.label || `Device ${i + 1}`, d.deviceId)));
    sel.value = items.some((d) => d.deviceId === value) ? value : '';
  };
  fill($('#micSel'), 'audioinput', cfg.mic);
  fill($('#outSel'), 'audiooutput', cfg.out);
  $('#cableState').textContent = list.some((d) => /cable input/i.test(d.label)) ? 'VB-CABLE found ✓' : 'VB-CABLE not found yet.';
}

// ---------- live mode ----------
let liveBusy = false;
async function toggleLive() {
  if (liveBusy) return;
  liveBusy = true;
  try {
    if (state.live) {
      const { stream, ctx } = state.live;
      state.live = null;
      stream.getTracks().forEach((t) => t.stop());
      await ctx.close();
    } else {
      const stream = await openMic();
      const ctx = new AudioContext({ sampleRate: cfg.rate, latencyHint: 'interactive' });
      await setOutput(ctx);
      const chain = await Engine.buildChain(ctx, state.params);
      const an = ctx.createAnalyser(), data = new Float32Array(an.fftSize);
      ctx.createMediaStreamSource(stream).connect(chain.input);
      chain.output.connect(ctx.destination);
      chain.output.connect(an);
      state.live = { stream, ctx, chain };
      const tick = () => {
        if (!state.live) { $('#meter').style.width = '0'; return; }
        an.getFloatTimeDomainData(data);
        $('#meter').style.width = Math.min(100, Math.max(...data) * 130) + '%';
        requestAnimationFrame(tick);
      };
      tick();
      await refreshDevices();
    }
  } catch (e) { toast(e.message); }
  liveBusy = false;
  const on = !!state.live;
  $('#liveBtn').textContent = on ? 'On' : 'Off';
  $('#liveBtn').setAttribute('aria-pressed', on);
  $('#liveInfo').textContent = on ? 'Live now. Use headphones to avoid feedback.' : '';
}

// ---------- recording ----------
let recBusy = false;
async function toggleRecord() {
  if (recBusy) return;
  recBusy = true;
  try {
    if (state.rec) await stopRecord();
    else {
      stopPlay();
      const stream = await openMic();
      const ctx = new AudioContext({ sampleRate: cfg.rate });
      await ctx.audioWorklet.addModule('worklet.js');
      const tap = new AudioWorkletNode(ctx, 'vgg-tap', { numberOfOutputs: 1, channelCount: 1, channelCountMode: 'explicit' });
      const chunks = [];
      tap.port.onmessage = (e) => {
        chunks.push(e.data);
        const sec = chunks.length * 128 / ctx.sampleRate;
        $('#time').textContent = clock(sec);
        $('#heroText').textContent = `Recording ${clock(sec)} · tap to stop`;
        if (sec >= 600 && state.rec) toggleRecord();
      };
      ctx.createMediaStreamSource(stream).connect(tap);
      tap.connect(ctx.destination); // tap outputs silence
      // Real-time preview: hear the changed voice while recording
      if (cfg.toggles[2] && !state.live) {
        await setOutput(ctx);
        const chain = await Engine.buildChain(ctx, state.params);
        ctx.createMediaStreamSource(stream).connect(chain.input);
        chain.output.connect(ctx.destination);
      }
      state.rec = { stream, ctx, chunks };
      recUI(true);
    }
  } catch (e) { toast(e.message); }
  recBusy = false;
}
function recUI(on) {
  $('.hero').classList.toggle('recording', on);
  $('#recBtn').textContent = on ? 'Stop' : 'Record';
  $('#heroRec').setAttribute('aria-label', on ? 'Stop recording' : 'Start recording');
  if (!on) $('#heroText').textContent = 'Tap to record';
}
async function stopRecord() {
  const { stream, ctx, chunks } = state.rec;
  state.rec = null;
  stream.getTracks().forEach((t) => t.stop());
  const rate = ctx.sampleRate;
  await ctx.close();
  recUI(false);
  const data = new Float32Array(chunks.reduce((n, c) => n + c.length, 0));
  chunks.reduce((o, c) => (data.set(c, o), o + c.length), 0);
  if (data.length < rate / 4) return toast('The recording was too short.');
  await useAudio(data, rate, `Recording ${new Date().toLocaleString()}`);
  go('studio');
  if (cfg.toggles[3]) await exportAudio('auto');
}

// ---------- recordings list (IndexedDB) ----------
const db = new Promise((resolve, reject) => {
  const r = indexedDB.open('voiceggs', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('rec', { keyPath: 'id' });
  r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error);
});
const tx = async (mode, fn) => {
  const d = await db;
  return new Promise((resolve, reject) => {
    const t = d.transaction('rec', mode), req = fn(t.objectStore('rec'));
    t.oncomplete = () => resolve(req.result); t.onerror = () => reject(t.error);
  });
};
async function useAudio(data, rate, name) {
  stopPlay();
  state.audio = data; state.rate = rate;
  $('#time').textContent = clock(data.length / rate);
  drawWave();
  await tx('readwrite', (s) => s.put({ id: Date.now(), name, voice: state.voice, rate, data })).catch(() => toast('Could not add to Recent.'));
  await renderRecent();
}
async function renderRecent() {
  const all = (await tx('readonly', (s) => s.getAll())).reverse();
  for (const old of all.slice(20)) await tx('readwrite', (s) => s.delete(old.id));
  const box = $('#recent');
  if (!all.length) { box.innerHTML = '<div class="muted">No recordings yet. Tap the mic to make one.</div>'; return; }
  box.replaceChildren(...all.slice(0, 4).map((r) => {
    const el = document.createElement('div');
    el.className = 'rec';
    el.innerHTML = `<button class="open"><svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="20" fill="#222"/><path d="M16 13l12 7-12 7z" fill="#fff"/></svg><span><b></b><span class="muted"></span></span></button><button class="del" aria-label="Delete recording">×</button>`;
    el.querySelector('b').textContent = r.name;
    el.querySelector('.muted').textContent = `${r.voice} · ${clock(r.data.length / r.rate)}`;
    el.querySelector('.open').onclick = () => { stopPlay(); state.audio = r.data; state.rate = r.rate; choose(r.voice); $('#time').textContent = clock(r.data.length / r.rate); go('studio'); };
    el.querySelector('.del').onclick = async () => { await tx('readwrite', (s) => s.delete(r.id)); renderRecent(); };
    return el;
  }));
}

// ---------- playback ----------
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function drawWave() {
  const c = $('#wave'), g = c.getContext('2d'), a = state.audio;
  g.clearRect(0, 0, c.width, c.height);
  g.fillStyle = a ? '#fff' : '#555';
  for (let x = 0; x < c.width; x += 12) {
    let m = 0;
    if (a) for (let i = Math.floor(x / c.width * a.length), end = Math.floor((x + 12) / c.width * a.length); i < end; i += 16) m = Math.max(m, Math.abs(a[i] || 0));
    const h = Math.max(8, Math.min(1, m * 1.6) * c.height);
    g.fillRect(x, (c.height - h) / 2, 7, h);
  }
}
function playIcon() {
  const on = !!state.player;
  $('#playBtn').innerHTML = `<svg width="22" height="22" viewBox="0 0 24 24" fill="#000" aria-hidden="true"><path d="${on ? 'M7 5h4v14H7zM13 5h4v14h-4z' : 'M8 5l11 7-11 7z'}"/></svg>`;
  $('#playBtn').setAttribute('aria-label', on ? 'Pause' : 'Play');
}
const processed = async () => (state.mode === 'Original' ? state.audio : Engine.render(state.audio, state.rate, state.params));
let playToken = 0;
function stopPlay() {
  playToken++;
  state.player?.close();
  state.player = null;
  playIcon();
}
async function play() {
  if (!state.audio) return toast('Record or import audio first.');
  stopPlay();
  const token = playToken;
  try {
    const data = await processed();
    if (token !== playToken) return;
    const ctx = new AudioContext({ sampleRate: state.rate });
    await setOutput(ctx);
    if (token !== playToken) return ctx.close();
    const buf = ctx.createBuffer(1, data.length, state.rate);
    buf.copyToChannel(data, 0);
    const src = new AudioBufferSourceNode(ctx, { buffer: buf });
    src.connect(ctx.destination);
    src.onended = () => { if (state.player === ctx) stopPlay(); };
    state.player = ctx; src.start(); playIcon();
  } catch (e) { toast(e.message); }
}

// ---------- export ----------
async function exportAudio(kind) { // 'save' | 'share' | 'auto'
  if (!state.audio) return toast('Record or import audio first.');
  try {
    const data = await processed();
    const kbps = cfg.toggles[0] ? 256 : 128;
    const bytes = cfg.format === 'WAV' ? Engine.wav(data, state.rate) : await Engine[cfg.format.toLowerCase()](data, state.rate, kbps);
    const name = `VoiceGGs ${state.voice} ${new Date().toISOString().slice(0, 19).replace(/[T:]/g, '-')}.${cfg.format.toLowerCase()}`;
    if (api) {
      const path = await api.save(kind, name, bytes);
      if (path) toast(kind === 'share' ? 'File ready. Drag it into your chat app.' : `Saved: ${path}`);
    } else {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([bytes])); a.download = name; a.click();
    }
  } catch (e) { toast(e.message); }
}

// ---------- import and text to voice ----------
async function decode(arrayBuffer, name) {
  const ctx = new AudioContext({ sampleRate: cfg.rate });
  try {
    const buf = await ctx.decodeAudioData(arrayBuffer);
    if (buf.duration > 600) throw new Error('Choose audio shorter than 10 minutes.');
    const mono = new Float32Array(buf.length);
    for (let c = 0; c < buf.numberOfChannels; c++) buf.getChannelData(c).forEach((s, i) => { mono[i] += s / buf.numberOfChannels; });
    await useAudio(mono, buf.sampleRate, name);
    go('studio');
  } finally { ctx.close(); }
}
function importAudio() {
  const input = Object.assign(document.createElement('input'), { type: 'file', accept: 'audio/*,video/mp4' });
  input.onchange = async () => {
    const f = input.files[0];
    if (f) await decode(await f.arrayBuffer(), f.name).catch((e) => toast(e.message || 'Cannot read that file.'));
  };
  input.click();
}
function textToVoice() {
  if (!api) return toast('Text to voice works in the Windows app.');
  const d = $('#ttsDlg');
  d.returnValue = '';
  d.showModal();
  d.onclose = async () => {
    const text = $('#ttsText').value.trim();
    if (d.returnValue !== 'ok' || !text) return;
    try {
      const bytes = await api.tts(text);
      await decode(new Uint8Array(bytes).buffer, text.slice(0, 40));
    } catch { toast('Windows could not create the speech.'); }
  };
}

// ---------- settings ----------
function renderToggles() {
  const labels = ['High quality audio', 'Noise reduction', 'Real-time preview', 'Auto save recordings'];
  $('#toggles').replaceChildren(...labels.map((label, i) => {
    const row = document.createElement('div');
    row.className = 'line';
    row.innerHTML = `<span>${label}</span><button class="switch" role="switch" aria-checked="${cfg.toggles[i]}" aria-label="${label}"><i></i></button>`;
    row.lastChild.onclick = async () => {
      cfg.toggles[i] = !cfg.toggles[i]; saveCfg(); renderToggles();
      if (i === 1 && state.live) { await toggleLive(); await toggleLive(); }
    };
    return row;
  }));
}
async function restartLive() { if (state.live) { await toggleLive(); await toggleLive(); } }

// ---------- start ----------
buildSliders();
renderToggles();
state.params = paramsFor(state.voice);
$('#level').value = cfg.level; $('#levelV').textContent = cfg.level + '%';
$('#rateSel').value = cfg.rate;
renderVoices(); renderStudio(); playIcon(); drawWave();
renderRecent().catch(() => {});
refreshDevices().then(async () => {
  // Device names stay hidden until the microphone has been opened once
  const s = await navigator.mediaDevices.getUserMedia({ audio: true });
  s.getTracks().forEach((t) => t.stop());
  await refreshDevices();
}).catch(() => {});
navigator.mediaDevices.addEventListener('devicechange', refreshDevices);

$$('[data-go]').forEach((b) => { b.onclick = () => go(b.dataset.go); });
$('#search').oninput = (e) => { state.query = e.target.value; renderVoices(); };
$('#level').oninput = (e) => { $('#levelV').textContent = e.target.value + '%'; };
$('#level').onchange = (e) => { cfg.level = +e.target.value; choose(state.voice); };
$('#applyBtn').onclick = () => go('studio');
$('#heroRec').onclick = toggleRecord;
$('#recBtn').onclick = toggleRecord;
$('#liveBtn').onclick = toggleLive;
$('#playBtn').onclick = () => (state.player ? stopPlay() : play());
$('#saveBtn').onclick = () => exportAudio('save');
$('#shareBtn').onclick = () => exportAudio('share');
$('#savePreset').onclick = saveMyVoice;
$('#importBtn').onclick = $('#importBtn2').onclick = importAudio;
$('#ttsBtn').onclick = $('#ttsBtn2').onclick = textToVoice;
$('#micSel').onchange = (e) => { cfg.mic = e.target.value; saveCfg(); restartLive(); };
$('#outSel').onchange = (e) => { cfg.out = e.target.value; saveCfg(); restartLive(); };
$('#rateSel').onchange = (e) => { cfg.rate = +e.target.value; saveCfg(); restartLive(); };
$('#winSound').onclick = () => (api ? api.sound() : toast('Available in the Windows app.'));
$('#privacyBtn').onclick = () => toast('Everything runs on your PC. Your voice is never uploaded anywhere.');
$('#rateBtn').onclick = () => toast('Thank you! Share Voice GG\'s with your friends.');
document.addEventListener('keydown', (e) => {
  if (!e.ctrlKey || e.repeat) return;
  const action = { r: toggleRecord, l: toggleLive, s: () => exportAudio('save') }[e.key.toLowerCase()];
  if (action) { e.preventDefault(); action(); }
});
