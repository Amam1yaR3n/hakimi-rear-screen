import { ID } from './config';
import type { SkillEvent } from './skill-fx';
export type Cue = 'pickup' | 'level' | 'evolve' | 'chest' | 'chestMulti' | 'heal' | 'magnet' | 'bomb' | 'transform' | 'revive' | 'death' | 'hurt' | 'hit' | 'ui' | 'uiBack';
export type SoundKind = Cue | 'reset' | 'eliteLaugh' | 'eliteHiss' | 'eliteCharge' | 'eliteJump' | 'kangarooImpact' | 'stopEliteLaugh' | 'stopEliteHiss' | 'stopEliteCharge' | 'stopEliteJump';

/** Offline layering, with a private deterministic noise stream (never gameplay randomness). */
class Patch {
    readonly buffer: AudioBuffer;
    private data: Float32Array;
    private seed = 7919;
    constructor(private ctx: AudioContext, duration: number) {
        this.buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duration), ctx.sampleRate);
        this.data = this.buffer.getChannelData(0);
    }
    tone(start: number, duration: number, from: number, to: number, level: number, harmonics = 0, metallic = false) {
        let phase = 0;
        this.layer(start, duration, (t, p) => {
            phase += 2 * Math.PI * (to + (from - to) * Math.exp(-p * 5)) / this.ctx.sampleRate;
            return level * (Math.sin(phase) + harmonics * Math.sin(phase * (metallic ? 2.73 : 2))) * Math.exp(-p * 2);
        });
        return this;
    }
    noise(start: number, duration: number, level: number, smooth = .3) {
        let low = 0;
        this.layer(start, duration, (_t, p) => {
            this.seed = (Math.imul(this.seed, 1664525) + 1013904223) | 0;
            const n = (this.seed >>> 0) / 2147483648 - 1;
            low += (n - low) * smooth;
            return low * level * Math.exp(-p * 3);
        });
        return this;
    }
    wave(duration: number, evolved: boolean) {
        let phase = 0;
        this.layer(0, duration, (t, p) => {
            // Rounded pressure pulse: no broadband hiss, sharp transient or large pitch dive.
            phase += 2 * Math.PI * (185 - 35 * p) / this.ctx.sampleRate;
            const swell = Math.sin(Math.PI * p) ** 1.4;
            const ripple = .82 + .18 * Math.cos(2 * Math.PI * p * (evolved ? 3 : 2));
            const body = Math.sin(phase) + (evolved ? .12 : .07) * Math.sin(phase * 2);
            return .48 * body * swell * ripple * Math.min(1, t / .012);
        });
        return this;
    }
    private layer(start: number, duration: number, sample: (t: number, p: number) => number) {
        const first = Math.floor(start * this.ctx.sampleRate), length = Math.ceil(duration * this.ctx.sampleRate);
        for (let i = 0; i < length && first + i < this.data.length; i++) {
            const t = i / this.ctx.sampleRate, p = i / length;
            this.data[first + i] += sample(t, p) * Math.min(1, t / .003) * Math.min(1, (duration - t) / .012);
        }
    }
    finish() {
        let peak = 0;
        for (const value of this.data) peak = Math.max(peak, Math.abs(value));
        // Only attenuate: preserve each patch's internal dynamics and quiet accents.
        if (peak > .85) for (let i = 0; i < this.data.length; i++) this.data[i] *= .85 / peak;
        return this.buffer;
    }
}

export function skillBuffer(ctx: AudioContext, e: SkillEvent) {
    const contact = e.phase === 'hit', healing = e.phase === 'heal' || e.phase === 'collect';
    const duration = healing ? .18 : contact ? .085 : e.id === ID.hiss ? .12 : e.id === ID.tornado ? .32 : e.id === ID.truck ? .34 : e.id === ID.bean ? .07 : .16;
    const p = new Patch(ctx, duration);
    if (healing) {
        p.tone(0, .12, 440, 660, .5).tone(.055, .12, 660, 880, .25);
    } else {
        switch (e.id) {
            case ID.hiss: p.wave(duration, e.evolved); break;
            case ID.aura: p.tone(0, duration, 330, 310, .55).tone(.015, .12, 495, 465, .22); break;
            case ID.claw: p.noise(0, .075, .8, .8).noise(.035, .075, .4, .45).tone(0, .09, 240, 90, .23); break;
            case ID.paw: p.tone(0, duration, 190, 58, .8, .15).noise(0, .025, .5, .7); break;
            case ID.gum: p.tone(0, duration, 480, 85, .65, .35).noise(.02, .025, .28); break;
            case ID.truck:
                if (contact) p.tone(0, duration, 130, 45, .65).noise(0, .04, .4);
                else p.tone(0, .16, 220, 205, .48, .25).tone(0, .16, 277, 260, .3)
                    .tone(.085, .25, 120, 43, .75, .4).noise(.09, .2, .45, .08);
                break;
            case ID.ear: p.noise(0, .06, .8, .9).tone(0, .07, 1250, 750, .24, .6, true).noise(.05, .075, .4, .65); break;
            case ID.chicken: p.tone(0, duration, 145, 43, .85, .2).noise(0, .04, .5, .2); break;
            case ID.bean: p.tone(0, duration, 600, 150, .65, .2).noise(0, .018, .35, .6); break;
            case ID.honey: p.tone(0, duration, 230, 58, .7, .3).tone(.035, .08, 320, 95, .3).noise(0, .06, .18, .08); break;
            case ID.mambo: p.tone(0, duration, 330, 294, .48).tone(.015, .14, 415, 370, .3).tone(.025, .12, 495, 440, .22); break;
            case ID.banana: p.noise(0, duration, .5, .18).tone(0, duration, 550, 210, .25); break;
            case ID.tornado: p.noise(0, duration, .55, .06).noise(.04, duration - .04, .25, .12); break;
            case ID.dart:
                p.tone(0, duration, e.phase === 'turn' ? 500 : 960, e.phase === 'turn' ? 780 : 420, .4, .45, true).noise(0, .06, .3, .4);
                if (e.critical) p.tone(0, .065, 1500, 1100, .35, .5, true);
                break;
        }
        if (e.evolved && e.id !== ID.hiss && e.id !== ID.tornado) p.tone(.025, Math.min(.12, duration - .025), 150, 65, .2, .2);
        if (e.second) p.tone(0, duration, 110, 45, .25);
    }
    return p.finish();
}

export function cueBuffer(ctx: AudioContext, kind: Cue, step = 0, rich = false) {
    const celebrations: Partial<Record<Cue, number[]>> = {
        level: [523, 659, 784], chest: [659, 784, 988], chestMulti: [523, 659, 784, 1047],
        evolve: [523, 659, 784, 1047, 1319], revive: [262, 392, 523, 784],
    };
    const notes = celebrations[kind];
    if (notes) {
        const duration = kind === 'evolve' ? .65 : kind === 'chestMulti' || kind === 'revive' ? .5 : .38;
        const p = new Patch(ctx, duration);
        notes.forEach((f, i) => p.tone(i * .065, duration - i * .065, f, f, .45, .12));
        if (kind === 'evolve') p.tone(.24, .4, 262, 262, .3).tone(.26, .36, 784, 784, .2);
        return p.finish();
    }
    const duration = kind === 'pickup' ? .075 : kind === 'hurt' ? .12 : kind === 'death' ? .38 : kind === 'bomb' ? 1.15 : kind === 'transform' ? .3 : kind === 'magnet' ? .22 : kind === 'heal' ? .2 : .085;
    const p = new Patch(ctx, duration);
    switch (kind) {
        case 'pickup': {
            const f = 660 * 2 ** ([0, 2, 4, 7, 9][step] / 12);
            p.tone(0, duration, f * 1.02, f, rich ? .46 : .55, .08);
            if (rich) p.tone(0, duration, f * 1.5, f * 1.5, .12);
            break;
        }
        case 'hurt': p.tone(0, duration, 190, 65, .7, .35).noise(0, .035, .4, .2); break;
        case 'heal': p.tone(0, .15, 440, 550, .5).tone(.045, .15, 660, 825, .3); break;
        case 'magnet': p.noise(0, duration, .3, .1).tone(0, duration, 220, 880, .55, .12); break;
        case 'bomb':
            // Crack, falling pressure thump, then rolling debris and a soft rumble tail.
            p.noise(0, .065, 1.1, .85)
                .tone(0, .5, 185, 42, .95, .28)
                .tone(.018, .85, 78, 32, .6, .18)
                .noise(.012, .48, .95, .26)
                .noise(.075, 1.075, .85, .055)
                .noise(.12, .14, .35, .65)
                .noise(.23, .18, .24, .5)
                .noise(.39, .23, .15, .35);
            break;
        case 'transform': p.tone(0, duration, 165, 440, .5, .3).tone(.07, .22, 330, 660, .35).noise(0, .18, .3); break;
        case 'death': p.tone(0, duration, 330, 82, .6).tone(.08, .28, 247, 61, .3); break;
        case 'uiBack': p.tone(0, duration, 620, 410, .45); break;
        case 'ui': p.tone(0, duration, 440, 660, .45); break;
        case 'hit': p.tone(0, duration, 200, 80, .5).noise(0, .025, .3); break;
    }
    return p.finish();
}
