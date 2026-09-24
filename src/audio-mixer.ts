export type AudioGroup = 'combat' | 'pickup' | 'reward' | 'ui' | 'alert';
type Voice = { source: AudioBufferSourceNode; gain: GainNode; group: AudioGroup; priority: number; contact: boolean; retiring: boolean; endsAt: number };

/** Shared budget and ducking for synthesized audio. Elite recordings bypass this bus. */
export class AudioMixer {
    private voices = new Set<Voice>();
    private buses: Record<AudioGroup, GainNode>;
    private rewardUntil = 0;
    private hurtUntil = 0;
    private elite = false;
    private timer?: ReturnType<typeof setTimeout>;
    constructor(private ctx: AudioContext, master: GainNode) {
        const limiter = ctx.createDynamicsCompressor();
        limiter.threshold.value = -12; limiter.knee.value = 3; limiter.ratio.value = 20;
        limiter.attack.value = .002; limiter.release.value = .09;
        const ceiling = ctx.createWaveShaper();
        const curve = new Float32Array(2049);
        for (let i = 0; i < curve.length; i++) {
            const x = 2 * i / (curve.length - 1) - 1;
            curve[i] = .8 * Math.tanh(x / .8);
        }
        ceiling.curve = curve;
        limiter.connect(ceiling); ceiling.connect(master);
        this.buses = { combat: ctx.createGain(), pickup: ctx.createGain(), reward: ctx.createGain(), ui: ctx.createGain(), alert: ctx.createGain() };
        for (const bus of Object.values(this.buses)) bus.connect(limiter);
    }
    setElite(active: boolean) { this.elite = active; this.updateDucking(); }
    private updateDucking() {
        const now = this.ctx.currentTime;
        this.buses.combat.gain.setTargetAtTime(Math.min(this.elite ? .7 : 1, now < this.rewardUntil ? .5 : 1, now < this.hurtUntil ? .55 : 1), now, .018);
        this.buses.pickup.gain.setTargetAtTime(now < this.hurtUntil ? .55 : 1, now, .018);
        clearTimeout(this.timer);
        const next = Math.min(...[this.rewardUntil, this.hurtUntil].filter(t => t > now));
        if (Number.isFinite(next)) this.timer = setTimeout(() => this.updateDucking(), Math.max(10, (next - now) * 1000 + 5));
    }
    private remove(v: Voice) {
        v.source.onended = null; v.source.stop(); v.source.disconnect(); v.gain.disconnect(); this.voices.delete(v);
    }
    private fade(v: Voice) {
        if (v.retiring) return;
        v.retiring = true;
        const now = this.ctx.currentTime;
        v.gain.gain.cancelScheduledValues(now);
        v.gain.gain.setTargetAtTime(0, now, .002);
        v.endsAt = now + .008;
        v.source.stop(v.endsAt);
    }
    stop(gameplayOnly = false) {
        for (const v of this.voices) if (!gameplayOnly || v.group === 'combat' || v.group === 'pickup' || v.group === 'alert') this.remove(v);
        this.hurtUntil = 0;
        if (!gameplayOnly) this.rewardUntil = 0;
        this.updateDucking();
    }
    play(buffer: AudioBuffer, group: AudioGroup, volume: number, priority: number, contact = false, duck?: 'reward' | 'hurt') {
        const active = [...this.voices].filter(v => !v.retiring);
        const combatFull = group === 'combat' && active.filter(v => v.group === 'combat').length >= 6;
        const contactFull = contact && active.filter(v => v.contact).length >= 2;
        if (active.length >= 12 || combatFull || contactFull) {
            const candidates = active.filter(v => (!combatFull || v.group === 'combat') && (!contactFull || v.contact));
            const victim = candidates.filter(v => v.priority < priority).sort((a, b) => a.priority - b.priority)[0];
            if (!victim) return false;
            this.fade(victim);
        }
        if (duck === 'reward') {
            for (const v of this.voices) if (v.group === 'reward' && v.priority >= 4) this.fade(v);
            this.rewardUntil = this.ctx.currentTime + buffer.duration;
        }
        if (duck === 'hurt') this.hurtUntil = this.ctx.currentTime + .12;
        this.updateDucking();
        const source = this.ctx.createBufferSource(), gain = this.ctx.createGain();
        source.buffer = buffer; gain.gain.value = volume;
        source.connect(gain); gain.connect(this.buses[group]);
        const voice: Voice = { source, gain, group, priority, contact, retiring: false, endsAt: 0 };
        this.voices.add(voice);
        source.onended = () => { source.disconnect(); gain.disconnect(); this.voices.delete(voice); };
        // Reserve the new slot now, but wait for fading voices to finish before sounding it.
        // This keeps the audible cap intact without cutting off the stolen voice abruptly.
        const start = Math.max(this.ctx.currentTime, ...[...this.voices].filter(v => v.retiring).map(v => v.endsAt));
        source.start(start);
        return true;
    }
}
