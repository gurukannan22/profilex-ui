/**
 * Every sound is made here from oscillators and noise, so there are no
 * recordings to download or license. Nothing plays until start() is called
 * from a tap. Announcements use the voices already on the visitor's device.
 */
export type Sound = ReturnType<typeof createSound>;

export function createSound() {
    let ctx: AudioContext | null = null, out: GainNode, hall: ConvolverNode, noise: AudioBuffer, rain: GainNode, rumble: GainNode, muffle: BiquadFilterNode;
    let on = false, riding = false, wet = false, bells = 0, clack = 0, talk = 0;

    const build = () => {
        ctx = new AudioContext();
        const c = ctx, limit = c.createDynamicsCompressor();
        out = c.createGain(); out.gain.value = 0; out.connect(limit); limit.connect(c.destination);
        noise = c.createBuffer(1, c.sampleRate * 3, c.sampleRate);
        const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        // A long open-air tail for the horn and the bells.
        const tail = c.createBuffer(2, c.sampleRate * 2.4, c.sampleRate);
        for (let s = 0; s < 2; s++) { const t = tail.getChannelData(s); for (let i = 0; i < t.length; i++) t[i] = (Math.random() * 2 - 1) * (1 - i / t.length) ** 3.2; }
        hall = c.createConvolver(); hall.buffer = tail;
        const back = c.createGain(); back.gain.value = 0.35; hall.connect(back); back.connect(out);
        const loop = (type: BiquadFilterType, freq: number, q: number, to: AudioNode) => { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = noise; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(to); s.start(); return g; };
        muffle = c.createBiquadFilter(); muffle.type = 'lowpass'; muffle.frequency.value = 9000; muffle.connect(out);
        rain = loop('bandpass', 2600, 0.35, muffle); rumble = loop('lowpass', 170, 0.7, out);
    };
    const fade = (g: GainNode, to: number, time = 0.6) => { if (ctx) g.gain.setTargetAtTime(to, ctx.currentTime, time / 3); };
    /** One note with a shaped envelope; `wetness` sends it to the open-air tail as well. */
    const note = (type: OscillatorType, freq: number, at: number, peak: number, rise: number, hold: number, fall: number, wetness = 0.5, cut = 0) => {
        // The clock stands still in a hidden tab, so notes made there would all sound at once later.
        if (document.hidden) return;
        const c = ctx!, o = c.createOscillator(), g = c.createGain();
        o.type = type; o.frequency.value = freq;
        g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(peak, at + rise); g.gain.setValueAtTime(peak, at + rise + hold); g.gain.exponentialRampToValueAtTime(0.0001, at + rise + hold + fall);
        if (cut) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; o.connect(f); f.connect(g); } else o.connect(g);
        g.connect(out);
        if (wetness) { const s = c.createGain(); s.gain.value = wetness; g.connect(s); s.connect(hall); }
        o.start(at); o.stop(at + rise + hold + fall + 0.05);
    };
    /** Two-tone diesel horn: a long blast and a short one. */
    const horn = () => {
        if (!on || !ctx) return;
        const t = ctx.currentTime + 0.05;
        for (const [s, len] of [[0, 1.15], [1.6, 0.4]]) for (const f of [311, 370, 466]) for (const bend of [-1.5, 1.5]) note('sawtooth', f + bend, t + s, 0.035, 0.07, len, 0.28, 0.8, 1500);
    };
    /** Bronze bell: a hum, a strike note and partials that are not quite in tune. */
    const bell = (base = 220, loud = 0.16, at = 0) => {
        if (!on || !ctx) return;
        const t = ctx.currentTime + 0.03 + at;
        for (const [r, p, d] of [[0.5, 0.5, 5], [1, 1, 3.6], [1.19, 0.6, 2.8], [1.5, 0.35, 2.2], [2, 0.6, 2], [2.52, 0.3, 1.2], [3.01, 0.22, 0.8], [4.1, 0.14, 0.45]]) note('sine', base * r, t, loud * p, 0.004, 0, d, 0.5);
    };
    const chime = (t: number) => { [523.25, 659.25, 783.99, 659.25].forEach((f, i) => { note('sine', f, t + i * 0.34, 0.12, 0.012, 0.05, 0.9, 0.35); note('sine', f * 2, t + i * 0.34, 0.03, 0.01, 0, 0.5, 0.2); }); };
    const hush = () => { clearTimeout(talk); if ('speechSynthesis' in window) speechSynthesis.cancel(); };
    /** Station chime, then the words if the device has a voice for them. */
    const announce = (ta: string, en: string, lang: 'en' | 'ta') => {
        if (!on || !ctx || document.hidden) return;
        hush();
        chime(ctx.currentTime + 0.05);
        if (!('speechSynthesis' in window)) return;
        talk = window.setTimeout(() => {
            if (!on) return;
            const voices = speechSynthesis.getVoices(), pick = (code: string) => voices.find((v) => v.lang.replace('_', '-').startsWith(code)), tamil = lang === 'ta' && pick('ta');
            const u = new SpeechSynthesisUtterance(tamil ? ta : en), voice = tamil || pick('en-IN') || pick('en');
            if (voice) u.voice = voice;
            u.lang = tamil ? 'ta-IN' : 'en-IN'; u.rate = 0.88; u.volume = 0.9;
            speechSynthesis.speak(u);
        }, 1700);
    };
    const wheels = () => { if (!on || !ctx || !riding) return; const t = ctx.currentTime; for (const s of [0, 0.11]) { note('triangle', 92, t + s, 0.11, 0.002, 0, 0.07, 0); note('square', 1250, t + s, 0.007, 0.001, 0, 0.03, 0); } };
    const settle = () => {
        if (!ctx) return;
        fade(rain, on && wet ? 0.16 : 0, 1.5); fade(rumble, on && riding ? 0.5 : 0, 1.2);
        clearInterval(clack); if (on && riding) clack = window.setInterval(wheels, 620);
    };
    const hidden = () => { if (!ctx) return; if (document.hidden) { hush(); void ctx.suspend(); } else if (on) void ctx.resume(); };
    document.addEventListener('visibilitychange', hidden);
    return {
        horn, bell, announce,
        start() { if (!ctx) build(); on = true; void ctx!.resume(); fade(out, 0.9, 0.3); settle(); },
        stop() { on = false; hush(); clearInterval(bells); if (ctx) fade(out, 0, 0.3); settle(); },
        ride(yes: boolean) { riding = yes; settle(); },
        rain(yes: boolean) { wet = yes; settle(); },
        /** Indoors, the weather is heard through the glass. */
        indoors(yes: boolean) { if (ctx) muffle.frequency.setTargetAtTime(yes ? 700 : 9000, ctx.currentTime, 0.2); },
        /** Temple bells: a few strokes on arrival, or ringing on through the festival. */
        temple(mode: 'off' | 'few' | 'festival') {
            clearInterval(bells);
            if (!on || mode === 'off') return;
            let i = 0;
            const ring = () => { bell(i % 2 ? 247 : 196, 0.13); if (mode === 'festival') bell(880, 0.03, 0.7); if (++i > (mode === 'few' ? 3 : 40)) clearInterval(bells); };
            ring(); bells = window.setInterval(ring, 1900);
        },
        dispose() { on = false; hush(); clearInterval(bells); clearInterval(clack); document.removeEventListener('visibilitychange', hidden); void ctx?.close(); },
    };
}
