import musicUrl from './assets/audio/funk-game-loop.mp3?url';

/** Independent music bus; effect mute and gameplay pauses do not interrupt menu music. */
export class BackgroundMusic {
    volume = .35;
    private ctx?: AudioContext;
    private gain?: GainNode;
    private buffer?: AudioBuffer;
    private source?: AudioBufferSourceNode;
    private loading?: Promise<void>;
    private paused = false;
    private offset = 0;
    private started = 0;
    unlock(ctx: AudioContext) {
        this.ctx = ctx;
        if (!this.gain) { this.gain = ctx.createGain(); this.gain.gain.value = this.volume * .5; this.gain.connect(ctx.destination); }
        if (!this.buffer && !this.loading) {
            this.loading = fetch(musicUrl).then(response => {
                if (!response.ok) throw new Error('Music unavailable');
                return response.arrayBuffer();
            }).then(data => ctx.decodeAudioData(data)).then(buffer => {
                this.buffer = buffer; this.start();
            }).catch(() => { /* Keep the game playable; a later gesture can retry. */ }).finally(() => { this.loading = undefined; });
        }
        this.start();
    }
    setVolume(value: number) {
        this.volume = Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : .35;
        if (this.ctx && this.gain) this.gain.gain.setTargetAtTime(this.volume * .5, this.ctx.currentTime, .02);
    }
    setPaused(paused: boolean) {
        this.paused = paused;
        if (paused && this.source && this.ctx && this.buffer) {
            this.offset = (this.offset + this.ctx.currentTime - this.started) % this.buffer.duration;
            this.source.stop(); this.source.disconnect(); this.source = undefined;
        } else if (!paused) this.start();
    }
    private start() {
        if (this.paused || this.source || !this.ctx || !this.gain || !this.buffer) return;
        const source = this.ctx.createBufferSource(); source.buffer = this.buffer; source.loop = true;
        source.connect(this.gain); source.start(0, this.offset);
        this.started = this.ctx.currentTime; this.source = source;
    }
}
