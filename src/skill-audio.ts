import { ID } from './config';
import type { SkillEvent } from './skill-fx';
import type { AudioMixer } from './audio-mixer';
import { skillBuffer } from './audio-synthesis';

export class SkillAudio {
    private buffers = new Map<string, AudioBuffer>();
    private last = new Map<string, number>();
    stop() { this.last.clear(); }
    play(ctx: AudioContext, mixer: AudioMixer, event: SkillEvent) {
        // Hiss gets one rounded pulse per cast, not another sound for each enemy in the cone.
        if (event.silent || event.phase === 'hit' && (event.id === ID.tornado || event.id === ID.paw || event.id === ID.chicken || event.id === ID.hiss)) return;
        const now = ctx.currentTime, contact = event.phase === 'hit';
        const key = `${event.id}:${event.phase}`;
        const gap = contact ? .12 : event.phase === 'heal' ? .3 : event.id === ID.hiss ? .16 : .075;
        if (now - (this.last.get(key) ?? -Infinity) < gap) return;
        if (contact && now - (this.last.get('contact') ?? -Infinity) < .06) return;
        if (contact && now - (this.last.get(`${event.id}:cast`) ?? -Infinity) < .055) return;
        const cacheKey = `${key}:${event.evolved}:${!!event.critical}:${!!event.second}`;
        let buffer = this.buffers.get(cacheKey);
        if (!buffer) { buffer = skillBuffer(ctx, event); this.buffers.set(cacheKey, buffer); }
        const volume = contact ? .055 : event.phase === 'heal' ? .065 : event.id === ID.tornado ? .035 : event.id === ID.hiss ? .055 : event.id === ID.honey && event.phase === 'cast' ? .045 : .1;
        const priority = contact ? event.critical ? 2 : 1 : event.phase === 'impact' || event.phase === 'collect' ? 3 : 2;
        if (mixer.play(buffer, 'combat', volume, priority, contact)) {
            this.last.set(key, now);
            if (contact) this.last.set('contact', now);
        }
    }
}
