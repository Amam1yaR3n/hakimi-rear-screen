import { ID, ITEMS, W, H } from './config';

/** Presentation-only data. Never read by damage, targeting, or random rolls. */
export type SkillEvent = {
    id: number;
    phase: 'cast' | 'hit' | 'impact' | 'heal' | 'turn' | 'collect';
    evolved: boolean;
    time: number;
    angle?: number;
    radius?: number;
    critical?: boolean;
    second?: boolean;
    amount?: number;
    silent?: boolean;
};
export const FX_INK = '#354136';
export const easeOut = (t: number) => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
export function strokePath(c: CanvasRenderingContext2D, color: string, width: number) {
    c.lineJoin = 'round'; c.lineCap = 'round';
    c.strokeStyle = FX_INK; c.lineWidth = width + 2; c.stroke();
    c.strokeStyle = color; c.lineWidth = width; c.stroke();
}
export function impactFlower(c: CanvasRenderingContext2D, radius: number, color: string, points = 7, angle = 0) {
    c.beginPath();
    for (let i = 0; i < points * 2; i++) {
        const a = angle + i * Math.PI / points, r = radius * (i % 2 ? .46 : 1);
        const x = Math.cos(a) * r, y = Math.sin(a) * r;
        if (i) c.lineTo(x, y); else c.moveTo(x, y);
    }
    c.closePath(); c.fillStyle = color; c.fill();
    c.strokeStyle = FX_INK; c.lineWidth = 1.5; c.lineJoin = 'round'; c.stroke();
}
/** Short local motion marks; these never represent an additional hitbox. */
export function motionTail(c: CanvasRenderingContext2D, x: number, y: number, angle: number, radius: number, color: string, evolved: boolean) {
    c.save(); c.translate(x, y); c.rotate(angle); c.globalAlpha *= evolved ? .38 : .23;
    c.lineCap = 'round';
    for (let i = 0; i < (evolved ? 3 : 1); i++) {
        const offset = (i - (evolved ? 1 : 0)) * radius * .42;
        c.beginPath(); c.moveTo(-radius * .7, offset);
        c.quadraticCurveTo(-radius * 1.6, offset * 1.2, -radius * (evolved ? 2.8 : 1.9), offset * 1.5);
        c.strokeStyle = color; c.lineWidth = Math.max(1.5, radius * .16); c.stroke();
    }
    c.restore();
}

type Mark = { x: number; y: number; event: SkillEvent; duration: number };
export class SkillEffects {
    private marks: Mark[] = [];
    private last = new Map<string, number>();
    reset() { this.marks = []; this.last.clear(); }
    receive(x: number, y: number, event: SkillEvent) {
        // Coalesce crowded contacts per material and spatial cell. Casts and real heals win over debris.
        const key = `${event.id}:${event.phase}:${!!event.critical}:${Math.floor(x / 60)}:${Math.floor(y / 60)}`;
        const gap = event.phase === 'hit' ? (event.critical ? .08 : .12) : event.phase === 'heal' ? .12 : .035;
        if (event.time - (this.last.get(key) ?? -Infinity) < gap) return;
        this.last.set(key, event.time);
        if (this.last.size > 256) {
            for (const [k, time] of this.last) if (event.time - time > 1) this.last.delete(k);
            while (this.last.size > 256) this.last.delete(this.last.keys().next().value!);
        }
        const duration = event.phase === 'heal' ? .42 : event.phase === 'collect' ? .5 : event.phase === 'impact' ? .28 : event.critical ? .26 : .2;
        if (this.marks.length >= 96) {
            const disposable = this.marks.findIndex(m => m.event.phase === 'hit' && !m.event.critical);
            if (disposable >= 0) this.marks.splice(disposable, 1);
            else if (event.phase === 'hit') return;
            else this.marks.shift();
        }
        this.marks.push({ x, y, event, duration });
    }
    draw(c: CanvasRenderingContext2D, time: number, ox: number, oy: number, player: { x: number; y: number }) {
        this.marks = this.marks.filter(m => time - m.event.time < m.duration);
        for (const m of this.marks) {
            const e = m.event, age = Math.max(0, time - e.time), p = age / m.duration;
            let x = m.x + ox, y = m.y + oy;
            if (x < -100 || x > W + 100 || y < -100 || y > H + 100) continue;
            const color = ITEMS[e.id]?.color ?? '#ece5c9';
            c.save(); c.globalAlpha = Math.min(1, (1 - p) * 2);
            if (e.phase === 'heal') {
                const travel = easeOut(p);
                x += (player.x - m.x) * travel; y += (player.y - m.y) * travel - Math.sin(p * Math.PI) * 18;
                c.translate(x, y); impactFlower(c, 3 + Math.sin(p * Math.PI) * 2, '#d9e7a6', 4);
            } else if (e.phase === 'collect') {
                c.translate(player.x + ox, player.y + oy); c.globalAlpha *= .65;
                for (let i = 0; i < 8; i++) {
                    const a = i * Math.PI / 4, r = 65 * (1 - easeOut(p)) + 10;
                    c.save(); c.translate(Math.cos(a) * r, Math.sin(a) * r); c.rotate(a);
                    c.fillStyle = '#ede3b7'; c.beginPath(); c.ellipse(0, 0, 5, 2, 0, 0, Math.PI * 2); c.fill(); c.restore();
                }
            } else {
                c.translate(x, y); c.rotate(e.angle ?? 0);
                if (e.id === ID.dart) {
                    const tint = e.evolved ? '#ffe2a0' : '#c7d7df';
                    c.strokeStyle = tint; c.lineCap = 'round';
                    if (e.phase === 'turn') {
                        // Open curved flashes communicate the reversal without an explosion ring.
                        c.rotate(age * 9); c.lineWidth = e.evolved ? 2.5 : 1.6;
                        for (let i = 0; i < 2; i++) {
                            c.beginPath(); c.arc(0, 0, 7 + easeOut(p) * 9, i * Math.PI, i * Math.PI + 1.5); c.stroke();
                        }
                    } else if (e.phase === 'cast') {
                        c.globalAlpha *= .65; c.lineWidth = 1.5;
                        for (const side of [-1, 1]) {
                            c.beginPath(); c.moveTo(4, side * 5); c.lineTo(15 + easeOut(p) * 9, side * 2); c.stroke();
                        }
                    } else {
                        // Compact metal contact streaks; the critical version is longer and gold.
                        c.rotate(.65); c.lineWidth = e.critical ? 2.6 : 1.5;
                        const reach = (e.critical ? 20 : 10) * (1 - p * .45);
                        for (let i = 0; i < (e.critical ? 4 : 3); i++) {
                            c.rotate(Math.PI * 2 / (e.critical ? 4 : 3));
                            c.beginPath(); c.moveTo(3 + p * 5, 0); c.lineTo(reach + p * 5, 0); c.stroke();
                        }
                    }
                } else if (e.phase === 'cast') {
                    c.globalAlpha *= .6;
                    if (e.id === ID.ear && e.evolved) {
                        for (let i = 0; i < 8; i++) {
                            const a = i * Math.PI / 4, r = 13 + easeOut(p) * 18;
                            c.beginPath(); c.moveTo(Math.cos(a) * r, Math.sin(a) * r);
                            c.lineTo(Math.cos(a) * (r + 7), Math.sin(a) * (r + 7)); strokePath(c, color, 2);
                        }
                    } else if (e.id === ID.bean || e.id === ID.banana) {
                        c.translate(11 + easeOut(p) * 5, 0); c.scale(1, e.evolved ? .75 : .5);
                        impactFlower(c, (e.evolved ? 10 : 6) * (1 - p * .5), color, e.id === ID.bean ? 5 : 4);
                    } else if (e.id === ID.claw || e.id === ID.hiss) {
                        c.beginPath(); c.arc(0, 0, 12 + easeOut(p) * 9, -.5, .5); strokePath(c, color, 2);
                    }
                } else if (e.phase === 'impact') {
                    // Landing marks stay inside the actual radius; use a flat flower, not a spreading damage ring.
                    const r = (e.radius ?? 24) * (.55 + easeOut(p) * .4);
                    c.save(); c.scale(1, .56);
                    impactFlower(c, r, e.id === ID.honey ? '#edbd5890' : '#f0e5c8a0', e.second ? 9 : 6, e.second ? .3 : 0);
                    c.restore();
                    if (e.id === ID.paw) {
                        c.globalAlpha *= .5; c.fillStyle = '#858873';
                        c.beginPath(); c.ellipse(0, 0, r * .2, r * .13, 0, 0, Math.PI * 2); c.fill();
                        for (let i = 0; i < 3; i++) { c.beginPath(); c.arc((i - 1) * r * .19, -r * .18, r * .07, 0, Math.PI * 2); c.fill(); }
                    }
                } else if (e.phase === 'turn') {
                    impactFlower(c, (e.critical ? 20 : e.evolved ? 12 : 6) * (1 - p * .6), e.evolved ? '#efe1a6' : '#c3cbc3', 4, .25);
                } else if (e.critical && e.id === ID.claw) {
                    for (let i = 0; i < 3; i++) {
                        const length = 12 + i * 3;
                        c.beginPath(); c.moveTo(-length, -9 + i * 8); c.lineTo(2, -3 + i * 6); c.lineTo(length, 4 + i * 5);
                        strokePath(c, '#f5d4a2', 3);
                    }
                } else {
                    if (e.id === ID.gum) {
                        c.beginPath(); c.moveTo(-9, 3); c.quadraticCurveTo(0, -10 * (1 - p), 10 + p * 8, 3); strokePath(c, '#e8aec9', 2);
                    } else if (e.id === ID.hiss) {
                        c.beginPath(); c.arc(-4, 0, 7 + p * 9, -.8, .8); strokePath(c, '#c7e9d6', 2);
                    } else if (e.id !== ID.tornado && e.id !== ID.aura && e.id !== ID.mambo && e.id !== ID.honey) {
                        impactFlower(c, (e.evolved ? 10 : 7) * (1 - p * .6), color, e.id === ID.bean ? 5 : 4);
                    }
                    const count = e.evolved ? 4 : 2;
                    for (let i = 0; i < count; i++) {
                        const a = i * 2.4 + e.id, r = 5 + easeOut(p) * (e.id === ID.truck ? 21 : 12);
                        c.save(); c.translate(Math.cos(a) * r, Math.sin(a) * r + p * p * 7); c.rotate(a + p);
                        c.fillStyle = color; c.strokeStyle = FX_INK; c.lineWidth = 1;
                        c.beginPath();
                        if (e.id === ID.banana) { c.moveTo(-4, -2); c.quadraticCurveTo(0, 4, 5, -2); c.quadraticCurveTo(0, 7, -4, -2); }
                        else if (e.id === ID.ear || e.id === ID.truck) { c.moveTo(-3, 2); c.lineTo(0, -3); c.lineTo(4, 2); c.closePath(); }
                        else c.ellipse(0, 0, e.id === ID.bean ? 3 : 2, 1.8, 0, 0, Math.PI * 2);
                        c.fill(); c.stroke(); c.restore();
                    }
                }
            }
            c.restore();
        }
    }
}
