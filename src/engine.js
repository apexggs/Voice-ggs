// Audio graph shared by live mode, preview playback and export.
(function () {
  const EQ_FREQ = [60, 250, 1000, 4000, 12000];

  async function buildChain(ctx, params) {
    await ctx.audioWorklet.addModule('worklet.js');
    const voice = new AudioWorkletNode(ctx, 'vgg-voice', {
      numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1], channelCount: 1, channelCountMode: 'explicit',
      processorOptions: { params }
    });
    const biq = (type, frequency) => new BiquadFilterNode(ctx, { type, frequency });
    const hp = biq('highpass', 10), lp = biq('lowpass', 20000), deep = biq('lowshelf', 180);
    const eq = EQ_FREQ.map((f, i) => biq(i === 0 ? 'lowshelf' : i === 4 ? 'highshelf' : 'peaking', Math.min(f, ctx.sampleRate / 2.2)));
    const limiter = new DynamicsCompressorNode(ctx, { threshold: -6, knee: 6, ratio: 12, attack: 0.003, release: 0.2 });
    const clip = new WaveShaperNode(ctx, { curve: new Float32Array([-0.98, 0, 0.98]) }); // never exceed full scale
    [voice, hp, lp, deep, ...eq, limiter, clip].reduce((a, b) => (a.connect(b), b));
    const update = (p) => {
      voice.port.postMessage(p);
      hp.frequency.value = p.hp || 10;
      lp.frequency.value = Math.min(p.lp || 20000, ctx.sampleRate / 2);
      deep.gain.value = p.deep * 0.14;
      eq.forEach((n, i) => { n.gain.value = p.eq[i]; });
    };
    update(params);
    return { input: voice, output: clip, update };
  }

  // Apply a voice to recorded samples and return the processed samples.
  async function render(samples, rate, params) {
    const latency = 2048; // samples added by the pitch engine
    const tail = (params.reverb ? 1.5 : 0.1) + (params.echo ? 1.5 : 0);
    const length = Math.ceil(samples.length / params.speed + tail * rate) + latency;
    const ctx = new OfflineAudioContext(1, length, rate);
    const chain = await buildChain(ctx, params);
    const buf = ctx.createBuffer(1, samples.length, rate);
    buf.copyToChannel(samples, 0);
    const src = new AudioBufferSourceNode(ctx, { buffer: buf, playbackRate: params.speed });
    src.connect(chain.input);
    chain.output.connect(ctx.destination);
    src.start();
    const done = await ctx.startRendering();
    return done.getChannelData(0).slice(latency);
  }

  function wav(samples, rate) {
    const v = new DataView(new ArrayBuffer(44 + samples.length * 2));
    const str = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
    str(0, 'RIFF'); v.setUint32(4, 36 + samples.length * 2, true); str(8, 'WAVEfmt ');
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    str(36, 'data'); v.setUint32(40, samples.length * 2, true);
    for (let i = 0; i < samples.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, samples[i])) * 32767, true);
    return new Uint8Array(v.buffer);
  }

  async function resample(samples, from, to) {
    if (from === to) return samples;
    const ctx = new OfflineAudioContext(1, Math.ceil(samples.length * to / from), to);
    const buf = ctx.createBuffer(1, samples.length, from);
    buf.copyToChannel(samples, 0);
    const src = new AudioBufferSourceNode(ctx, { buffer: buf });
    src.connect(ctx.destination); src.start();
    return (await ctx.startRendering()).getChannelData(0);
  }

  async function mp3(samples, rate, kbps) {
    const r = rate > 48000 ? 48000 : rate;
    const data = await resample(samples, rate, r);
    const enc = new lamejs.Mp3Encoder(1, r, kbps);
    const pcm = Int16Array.from(data, (s) => Math.max(-1, Math.min(1, s)) * 32767);
    const parts = [];
    for (let i = 0; i < pcm.length; i += 1152) parts.push(new Uint8Array(enc.encodeBuffer(pcm.subarray(i, i + 1152))));
    parts.push(new Uint8Array(enc.flush()));
    return new Uint8Array(await new Blob(parts).arrayBuffer());
  }

  async function m4a(samples, rate, kbps) {
    const r = rate === 44100 ? 44100 : 48000;
    const data = await resample(samples, rate, r);
    const config = { codec: 'mp4a.40.2', sampleRate: r, numberOfChannels: 1, bitrate: Math.min(kbps, 192) * 1000 };
    if (!window.AudioEncoder || !(await AudioEncoder.isConfigSupported(config)).supported) throw new Error('M4A is not supported on this PC. Choose MP3 or WAV.');
    const muxer = new Mp4Muxer.Muxer({ target: new Mp4Muxer.ArrayBufferTarget(), audio: { codec: 'aac', numberOfChannels: 1, sampleRate: r }, fastStart: 'in-memory' });
    let failure;
    const enc = new AudioEncoder({ output: (c, m) => muxer.addAudioChunk(c, m), error: (e) => { failure = e; } });
    enc.configure(config);
    const audio = new AudioData({ format: 'f32', sampleRate: r, numberOfFrames: data.length, numberOfChannels: 1, timestamp: 0, data: data.slice() });
    enc.encode(audio); audio.close();
    await enc.flush();
    if (failure) throw failure;
    muxer.finalize();
    return new Uint8Array(muxer.target.buffer);
  }

  window.Engine = { buildChain, render, wav, mp3, m4a };
})();
