import type { Game } from './game';
import { W, H } from './config';

const TAU = Math.PI * 2;
const clamp = (v: number) => Math.max(0, Math.min(1, v));
/** Soft, uneven spirit ribbons: no rigid rings, orbiting nodes or geometric sigils. */
export function drawAura(c: CanvasRenderingContext2D, x: number, y: number, r: number, evolved: boolean, time: number, pulseAt: number) {
    const phase = (time - pulseAt) / .36;
    const pulse = phase >= 0 && phase < 1 ? Math.sin(phase * Math.PI) : 0;
    c.save(); c.translate(x, y); c.scale(r, r);
    // A quiet, irregular wash leaves the character and nearby enemies visible.
    c.beginPath();
    for (let i = 0; i <= 96; i++) {
        const a = i / 96 * TAU;
        const edge = .945 + .022 * Math.sin(a * 5 + time * .65) + .014 * Math.sin(a * 3 - time * .43);
        if (!i) c.moveTo(Math.cos(a) * edge, Math.sin(a) * edge);
        else c.lineTo(Math.cos(a) * edge, Math.sin(a) * edge);
    }
    c.closePath(); c.fillStyle = '#b49aca'; c.globalAlpha = .06 + pulse * .035; c.fill();
    // Tapered crescent-shaped clouds drift at different speeds and breathe rather than orbit as a unit.
    for (let i = 0; i < (evolved ? 5 : 3); i++) {
        const start = i * 2.37 + Math.sin(time * .28 + i * 1.7) * .24;
        const span = 1.08 + .27 * Math.sin(i * 3.1 + .6);
        const base = .82 + .055 * Math.sin(i * 2.1 + time * .55);
        const thickness = (evolved ? .12 : .085) + pulse * .035;
        c.beginPath();
        for (let j = 0; j <= 32; j++) {
            const t = j / 32, a = start + span * t;
            const rr = base + Math.sin(t * Math.PI) * .08 + Math.sin(a * 4 + time * .8) * .018;
            if (!j) c.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
            else c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
        }
        for (let j = 32; j >= 0; j--) {
            const t = j / 32, a = start + span * t;
            const rr = base + Math.sin(t * Math.PI) * (.08 - thickness) + Math.sin(a * 4 + time * .8) * .018;
            c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
        }
        c.closePath(); c.fillStyle = i % 2 ? '#d3b8e6' : '#a886c2';
        c.globalAlpha = .38 + pulse * .22; c.fill();
    }
    // Uneven little tongues of spirit flame unfurl from the rim, staying inside the hit radius.
    const count = evolved ? 9 : 5;
    for (let i = 0; i < count; i++) {
        const a = i * 2.39996 + .12 * Math.sin(time * .45 + i);
        const breath = .5 + .5 * Math.sin(time * 1.8 + i * 1.9);
        const length = (evolved ? .13 : .075) + breath * .045 + pulse * .035;
        const width = (evolved ? .055 : .038) * (.8 + breath * .3);
        c.save(); c.rotate(a); c.translate(.77 - .025 * Math.sin(i * 4), 0);
        c.beginPath(); c.moveTo(-.025, width);
        c.bezierCurveTo(length * .1, width * 1.7, length * .55, -width * .65, length, -width * .45);
        c.bezierCurveTo(length * .48, -width * .45, length * .48, -width * 1.8, 0, -width);
        c.bezierCurveTo(-.045, -width, -.055, width * .3, -.025, width);
        c.closePath(); c.fillStyle = evolved ? '#c7a1df' : '#cdb7df'; c.globalAlpha = .42 + breath * .15 + pulse * .2; c.fill();
        if (evolved) {
            c.beginPath(); c.moveTo(-.012, width * .5);
            c.quadraticCurveTo(length * .15, -width * .6, length * .66, -width * .4);
            c.quadraticCurveTo(length * .16, width * .6, -.012, width * .5);
            c.fillStyle = '#f3dfb0'; c.globalAlpha = .5 + pulse * .25; c.fill();
        }
        c.restore();
    }
    c.restore();
}

/** Pool materials share one translucent layer, so overlapping pools cannot turn opaque brown. */
export class HoneyGroundArt {
    private layer?: HTMLCanvasElement;
    draw(c: CanvasRenderingContext2D, g: Game, ox: number, oy: number) {
        if (!g.honeyPools.length) return;
        const layer = this.layer ??= document.createElement('canvas');
        if (layer.width !== W || layer.height !== H) { layer.width = W; layer.height = H; }
        const p = layer.getContext('2d');
        if (!p) return;
        p.clearRect(0, 0, W, H);
        for (const pool of g.honeyPools) {
            const x = pool.x + ox, y = pool.y + oy, r = pool.radius;
            if (x + r < 0 || x - r > W || y + r < 0 || y - r > H) continue;
            if (pool.fall > 0) {
                c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = '#e6b44c18'; c.fill(); c.restore();
                continue;
            }
            const age = Math.max(0, g.time - pool.born - .35);
            const fade = clamp(pool.life / .4), seed = pool.born * 2.37;
            // Stable per-pool orientation: steering changes position, never the artwork.
            const direction = seed;
            // Fast spread followed by one heavy rebound. The edge never exceeds the damage radius.
            const spread = age < .16 ? .6 + .4 * Math.sin(age / .16 * Math.PI / 2)
                : 1 - .035 * Math.sin(Math.min(1, (age - .16) / .24) * Math.PI);
            p.save(); p.translate(x, y); p.rotate(direction); p.scale(r * spread, r * spread);
            p.globalAlpha = fade; p.lineJoin = 'round'; p.lineCap = 'round';
            p.beginPath();
            for (let i = 0; i <= 96; i++) {
                const a = i / 96 * TAU;
                const edge = .956 + .022 * Math.sin(a * 5 + seed + Math.sin(age * 1.7) * .22)
                    + .012 * Math.cos(a * 9 - seed);
                const px = Math.cos(a) * edge, py = Math.sin(a) * edge;
                if (!i) p.moveTo(px, py); else p.lineTo(px, py);
            }
            p.closePath(); p.fillStyle = pool.evolved ? '#dfa335' : '#e8b34d'; p.fill();
            p.clip();
            // Surface highlights convey syrup without tracing the damage boundary.
            p.beginPath(); p.moveTo(-.65, -.3);
            p.bezierCurveTo(-.35, -.58, -.03, -.47, .2, -.52);
            p.strokeStyle = '#ffebb2'; p.lineWidth = .075; p.stroke();
            p.beginPath(); p.ellipse(.35, .42, .18, .035, -.2, 0, TAU); p.fillStyle = '#fbd98b'; p.fill();
            for (let i = 0; i < 3; i++) {
                const t = (age * .48 + i * .31 + seed % 1) % 1;
                const bx = Math.cos(i * 2.4 + seed) * .48, by = Math.sin(i * 2.4 + seed) * .46;
                p.globalAlpha = fade * (t < .8 ? .8 : (1 - t) * 4);
                const br = .025 + .035 * Math.min(1, t / .8);
                p.beginPath(); p.arc(bx, by, br, 0, TAU);
                p.fillStyle = '#f7cf75'; p.strokeStyle = '#b47b32'; p.lineWidth = .015;
                if (t < .8) p.fill(); p.stroke();
                if (t < .8) {
                    p.beginPath(); p.arc(bx - br * .2, by - br * .25, br * .28, 0, TAU); p.fillStyle = '#fff0be'; p.fill();
                }
            }
            p.restore();
        }
        c.save(); c.globalAlpha *= .65; c.drawImage(layer, 0, 0); c.restore();
    }
}
