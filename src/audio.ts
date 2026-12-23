import { BackgroundMusic } from './background-music';
import { SkillAudio } from './skill-audio';
import { AudioMixer } from './audio-mixer';
import { cueBuffer, type Cue, type SoundKind } from './audio-synthesis';
import type { SkillEvent } from './skill-fx';
const eliteLaughUrl = `${import.meta.env.BASE_URL}assets/audio/naiwa-laugh.wav`;
type AttackVoice = { kind: 'laugh' | 'hiss' | 'charge' | 'jump' | 'impact'; offset: number; startedAt: number; source?: AudioBufferSourceNode; gain?: GainNode };
// Elite attacks are quieter overall; Maodie's hiss receives the largest reduction.
const attackVolumes: Record<AttackVoice['kind'], number> = { laugh: .5, hiss: .25, charge: .5, jump: .5, impact: .5 };

export class Sound {
    readonly music = new BackgroundMusic();
    private readonly skillAudio = new SkillAudio();
    skill(event: SkillEvent) {
        if (!this.ctx || !this.master || this.muted || this.gameplayPaused) return;
        if (this.mixer) this.skillAudio.play(this.ctx, this.mixer, event);
    }
    ctx: AudioContext | null = null;
    volume = 1;
    private master: GainNode | null = null;
    private mixer?: AudioMixer;
    private cues = new Map<string, AudioBuffer>();
    private pickupTimer?: ReturnType<typeof setTimeout>;
    private pickupAmount = 0;
    private pickupStep = -1;
    private pickupLast = -Infinity;
    private pickupPlayed = -Infinity;
    private clearPickups() {
        clearTimeout(this.pickupTimer); this.pickupTimer = undefined;
        this.pickupAmount = 0; this.pickupStep = -1;
        this.pickupLast = this.pickupPlayed = -Infinity;
    }
    private queuePickup(amount: number) {
        if (!this.ctx || this.gameplayPaused) return;
        const now = this.ctx.currentTime;
        if (now - this.pickupLast > .45) this.pickupStep = -1;
        this.pickupLast = now;
        this.pickupAmount += Math.max(0, Number.isFinite(amount) ? amount : 0);
        if (this.pickupTimer !== undefined) return;
        // Brief first window gathers same-frame drops; subsequent windows maintain 90 ms spacing.
        this.pickupTimer = setTimeout(() => this.flushPickup(), Math.max(16, (this.pickupPlayed + .09 - now) * 1000));
    }
    private flushPickup() {
        this.pickupTimer = undefined;
        if (!this.ctx || this.muted || this.gameplayPaused) { this.clearPickups(); return; }
        if (this.ctx.currentTime - this.pickupPlayed < .09) {
            this.pickupTimer = setTimeout(() => this.flushPickup(), 10); return;
        }
        const amount = this.pickupAmount; this.pickupAmount = 0;
        if (amount <= 0) return;
        this.pickupStep = Math.min(4, this.pickupStep + 1);
        this.pickupPlayed = this.ctx.currentTime;
        this.playCue('pickup', this.pickupStep, amount >= 8);
    }
    private playCue(kind: Cue, step = 0, rich = false) {
        if (!this.ctx || !this.mixer) return;
        const key = `${kind}:${step}:${rich}`;
        let buffer = this.cues.get(key);
        if (!buffer) { buffer = cueBuffer(this.ctx, kind, step, rich); this.cues.set(key, buffer); }
        if (kind === 'bomb') {
            this.mixer.play(buffer, 'alert', .55, 6);
            return;
        }
        const celebration = ['level', 'evolve', 'chest', 'chestMulti', 'revive'].includes(kind);
        const group = kind === 'pickup' ? 'pickup' : kind === 'ui' || kind === 'uiBack' ? 'ui' : kind === 'hurt' ? 'alert' : kind === 'hit' ? 'combat' : 'reward';
        const priority = kind === 'hurt' || kind === 'death' ? 6 : celebration ? 5 : group === 'reward' ? 4 : kind === 'pickup' ? 3 : group === 'ui' ? 4 : 1;
        this.mixer.play(buffer, group, kind === 'pickup' ? .085 : group === 'ui' ? .07 : celebration ? .14 : .12, priority, kind === 'hit', celebration ? 'reward' : kind === 'hurt' ? 'hurt' : undefined);
    }
    private syncElite() {
        this.mixer?.setElite(!this.gameplayPaused && [...this.attackVoices.values()].some(v => !!v.source));
    }
    get muted() { return this.volume === 0; }
    set muted(value: boolean) { this.setVolume(value ? 0 : 1); }
    setVolume(value: number) {
        this.volume = Math.max(0, Math.min(1, value));
        if (this.volume === 0) { this.skillAudio.stop(); this.mixer?.stop(); this.clearPickups(); }
        if (this.master && this.ctx) this.master.gain.setTargetAtTime(this.volume, this.ctx.currentTime, .015);
    }
    private last = new Map<string, number>();
    private jumpBuffer: AudioBuffer | null = null;
    private jumpLoading: Promise<void> | null = null;
    private impactBuffer: AudioBuffer | null = null;
    private chargeBuffer: AudioBuffer | null = null;
    private chargeLoading: Promise<void> | null = null;
    private hissBuffer: AudioBuffer | null = null;
    private hissLoading: Promise<void> | null = null;
    private laughEnvelope = new Float32Array(0);
    private readonly envelopeRate = 100;
    private laughBuffer: AudioBuffer | null = null;
    private laughLoading: Promise<void> | null = null;
    private attackVoices = new Map<number, AttackVoice>();
    private gameplayPaused = true;

    private loadLaugh() {
        if (!this.ctx || this.laughLoading) return;
        const ctx = this.ctx;
        this.laughLoading = fetch(eliteLaughUrl)
            .then(response => {
                if (!response.ok) throw new Error(`Laugh audio: ${response.status}`);
                return response.arrayBuffer();
            })
            .then(bytes => ctx.decodeAudioData(bytes))
            .then(buffer => {
                this.laughBuffer = buffer;
                // Short RMS windows follow the audible laugh syllables, even when muted.
                const step = Math.max(1, Math.floor(buffer.sampleRate / this.envelopeRate));
                this.laughEnvelope = new Float32Array(Math.ceil(buffer.length / step));
                let peak = 0;
                for (let i = 0; i < this.laughEnvelope.length; i++) {
                    let energy = 0;
                    const end = Math.min(buffer.length, (i + 1) * step);
                    for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
                        const data = buffer.getChannelData(channel);
                        for (let j = i * step; j < end; j++) energy += data[j] * data[j];
                    }
                    const rms = Math.sqrt(energy / ((end - i * step) * buffer.numberOfChannels));
                    this.laughEnvelope[i] = rms;
                    peak = Math.max(peak, rms);
                }
                if (peak > 0) for (let i = 0; i < this.laughEnvelope.length; i++) this.laughEnvelope[i] /= peak;
                for (const [id, voice] of this.attackVoices) this.resumeAttack(id, voice);
            })
            .catch(error => {
                console.warn('奶蛙笑声音频加载失败', error);
                for (const [id, voice] of this.attackVoices) if (voice.kind === 'laugh') this.stopAttack(id);
                this.laughLoading = null;
            });
    }
    private loadJump() {
        if (!this.ctx || this.jumpLoading) return;
        const ctx = this.ctx;
        this.jumpLoading = fetch(`${import.meta.env.BASE_URL}assets/audio/kangaroo-jump.wav`)
            .then(response => {
                if (!response.ok) throw new Error(`Jump audio: ${response.status}`);
                return response.arrayBuffer();
            })
            .then(bytes => ctx.decodeAudioData(bytes))
            .then(buffer => {
                this.jumpBuffer = buffer;
                for (const [id, voice] of this.attackVoices) if (voice.kind === 'jump') this.resumeAttack(id, voice);
            })
            .catch(error => {
                console.warn('美团袋鼠起跳音频加载失败', error);
                for (const [id, voice] of this.attackVoices) if (voice.kind === 'jump') this.stopAttack(id);
                this.jumpLoading = null;
            });
    }
    private makeImpact() {
        if (!this.ctx || this.impactBuffer) return;
        const rate = this.ctx.sampleRate, duration = .24;
        this.impactBuffer = this.ctx.createBuffer(1, Math.ceil(rate * duration), rate);
        const data = this.impactBuffer.getChannelData(0);
        let phase = 0;
        for (let i = 0; i < data.length; i++) {
            const t = i / rate, envelope = Math.min(1, t / .004) * Math.pow(1 - t / duration, 3);
            phase += Math.PI * 2 * (48 + 95 * Math.exp(-t * 32)) / rate;
            data[i] = envelope * (.32 * Math.sin(phase) + .07 * (Math.random() * 2 - 1) * Math.exp(-t * 28));
        }
    }
    private loadCharge() {
        if (!this.ctx || this.chargeLoading) return;
        const ctx = this.ctx;
        this.chargeLoading = fetch(`${import.meta.env.BASE_URL}assets/audio/niulai-charge.wav`)
            .then(response => {
                if (!response.ok) throw new Error(`Charge audio: ${response.status}`);
                return response.arrayBuffer();
            })
            .then(bytes => ctx.decodeAudioData(bytes))
            .then(buffer => {
                this.chargeBuffer = buffer;
                for (const [id, voice] of this.attackVoices) if (voice.kind === 'charge') this.resumeAttack(id, voice);
            })
            .catch(error => {
                console.warn('牛来冲撞音频加载失败', error);
                for (const [id, voice] of this.attackVoices) if (voice.kind === 'charge') this.stopAttack(id);
                this.chargeLoading = null;
            });
    }
    private loadHiss() {
        if (!this.ctx || this.hissLoading) return;
        const ctx = this.ctx;
        this.hissLoading = fetch(`${import.meta.env.BASE_URL}assets/audio/maodie-hiss.wav`)
            .then(response => {
                if (!response.ok) throw new Error(`Hiss audio: ${response.status}`);
                return response.arrayBuffer();
            })
            .then(bytes => ctx.decodeAudioData(bytes))
            .then(buffer => {
                this.hissBuffer = buffer;
                for (const [id, voice] of this.attackVoices) this.resumeAttack(id, voice);
            })
            .catch(error => {
                console.warn('耄耋哈气音频加载失败', error);
                for (const [id, voice] of this.attackVoices) if (voice.kind === 'hiss') this.stopAttack(id);
                this.hissLoading = null;
            });
    }
    laughLevel(id: number, delay = 0) {
        const voice = this.attackVoices.get(id);
        if (!voice || voice.kind !== 'laugh' || !this.ctx) return 0;
        const time = voice.offset + (voice.source ? Math.max(0, this.ctx.currentTime - voice.startedAt) : 0) - delay;
        if (time < 0) return 0;
        const position = time * this.envelopeRate, index = Math.floor(position);
        const a = this.laughEnvelope[index] ?? 0, b = this.laughEnvelope[index + 1] ?? 0;
        return a + (b - a) * (position - index);
    }
    private resumeAttack(id: number, voice: AttackVoice) {
        const buffer = voice.kind === 'jump' ? this.jumpBuffer : voice.kind === 'impact' ? this.impactBuffer : voice.kind === 'charge' ? this.chargeBuffer : voice.kind === 'laugh' ? this.laughBuffer : this.hissBuffer;
        if (this.gameplayPaused || !this.ctx || !this.master || !buffer || voice.source) return;
        if (voice.offset >= buffer.duration) { this.attackVoices.delete(id); this.syncElite(); return; }
        const source = this.ctx.createBufferSource();
        source.buffer = buffer;
        const gain = this.ctx.createGain();
        gain.gain.value = attackVolumes[voice.kind];
        source.connect(gain);
        gain.connect(this.master);
        voice.gain = gain;
        voice.source = source;
        voice.startedAt = this.ctx.currentTime;
        source.onended = () => {
            source.disconnect();
            gain.disconnect();
            if (voice.source === source && this.attackVoices.get(id) === voice) this.attackVoices.delete(id);
            this.syncElite();
        };
        source.start(0, voice.offset);
        this.syncElite();
    }
    stopAttack(id: number) {
        const voice = this.attackVoices.get(id);
        if (!voice) return;
        this.attackVoices.delete(id);
        const source = voice.source;
        voice.source = undefined;
        if (source) { source.onended = null; source.stop(); source.disconnect(); }
        voice.gain?.disconnect();
        voice.gain = undefined;
        this.syncElite();
    }
    stopGameplay() {
        this.skillAudio.stop(); this.mixer?.stop(true); this.clearPickups();
        for (const id of this.attackVoices.keys()) this.stopAttack(id);
        this.gameplayPaused = true;
    }
    setGameplayPaused(paused: boolean) {
        if (this.gameplayPaused === paused) return;
        this.gameplayPaused = paused;
        if (paused) { this.skillAudio.stop(); this.mixer?.stop(true); this.clearPickups(); }
        for (const [id, voice] of this.attackVoices) {
            if (!paused) { this.resumeAttack(id, voice); continue; }
            const source = voice.source;
            if (!source || !this.ctx) continue;
            voice.offset += Math.max(0, this.ctx.currentTime - voice.startedAt);
            voice.source = undefined;
            source.onended = null;
            source.stop(); source.disconnect();
            voice.gain?.disconnect();
            voice.gain = undefined;
        }
        this.syncElite();
    }
    unlock() { this.ctx ??= new AudioContext();
        if (!this.master) { this.master = this.ctx.createGain(); this.master.gain.value = this.volume; this.master.connect(this.ctx.destination); }
        this.mixer ??= new AudioMixer(this.ctx, this.master);
        this.skillAudio.preload(this.ctx);
        this.syncElite();
        this.music.unlock(this.ctx);
        void this.ctx.resume(); this.loadLaugh(); this.loadHiss(); this.loadCharge(); this.loadJump(); this.makeImpact(); }
    play(kind: SoundKind, enemyId?: number, amount = 1) {
        if (kind === 'reset') { this.stopGameplay(); this.mixer?.stop(); this.last.clear(); return; }
        if (kind === 'stopEliteLaugh' || kind === 'stopEliteHiss' || kind === 'stopEliteCharge' || kind === 'stopEliteJump') { if (enemyId !== undefined) this.stopAttack(enemyId); return; }
        if (kind === 'eliteLaugh' || kind === 'eliteHiss' || kind === 'eliteCharge' || kind === 'eliteJump' || kind === 'kangarooImpact') {
            if (!this.ctx || enemyId === undefined) return;
            this.stopAttack(enemyId);
            const voice: AttackVoice = { kind: kind === 'eliteJump' ? 'jump' : kind === 'kangarooImpact' ? 'impact' : kind === 'eliteCharge' ? 'charge' : kind === 'eliteLaugh' ? 'laugh' : 'hiss', offset: 0, startedAt: 0 };
            this.attackVoices.set(enemyId, voice);
            if (voice.kind === 'jump') this.loadJump(); else if (voice.kind === 'impact') this.makeImpact(); else if (voice.kind === 'charge') this.loadCharge(); else if (voice.kind === 'laugh') this.loadLaugh(); else this.loadHiss();
            this.resumeAttack(enemyId, voice);
            return;
        }
        if (!this.ctx || this.muted) return;
        if (kind === 'pickup') { this.queuePickup(amount); return; }
        if ((kind === 'hurt' || kind === 'hit' || kind === 'bomb') && this.gameplayPaused) return;
        const now = this.ctx.currentTime;
        if (now - (this.last.get(kind) ?? -Infinity) < (kind === 'hurt' ? .12 : .06)) return;
        this.last.set(kind, now);
        if (kind === 'death') { this.mixer?.stop(); this.clearPickups(); }
        this.playCue(kind);
    }
}
