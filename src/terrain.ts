/** Infinite sparse forest. World data is shared by physics and Canvas rendering. */
export const TERRAIN_CHUNK = 512;
const CELL = 256;
export type Point = { x: number; y: number };
export type ForestObstacle = Point & { id: string; kind: 'tree' | 'rock'; radius: number; variant: number; scale: number };
export type ForestDecoration = Point & { kind: 'grass' | 'flowers' | 'pebbles' | 'bush'; scale: number; variant: number };
export type ForestChunk = { x: number; y: number; obstacles: ForestObstacle[]; decorations: ForestDecoration[] };
export type ForestNavigation = { obstacle?: string; side?: number; stuck?: number; lastX?: number; lastY?: number };

export function forestHash(x: number, y: number, salt = 0) {
    let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(salt + 1, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
// Smooth world-space paths, independent of chunk boundaries and generation order.
export function forestPathY(x: number) { return Math.sin(x / 780) * 115 + Math.sin(x / 1930) * 90; }
export function forestPathX(y: number) { return 670 + Math.sin(y / 920) * 135; }
export function onForestPath(x: number, y: number, margin = 0) {
    return Math.abs(y - forestPathY(x)) < 35 + margin || Math.abs(x - forestPathX(y)) < 28 + margin;
}

export class Forest {
    private chunks = new Map<string, ForestChunk>();
    chunk(cx: number, cy: number): ForestChunk {
        const key = `${cx},${cy}`;
        const cached = this.chunks.get(key);
        if (cached) { this.chunks.delete(key); this.chunks.set(key, cached); return cached; }
        const chunk: ForestChunk = { x: cx * TERRAIN_CHUNK, y: cy * TERRAIN_CHUNK, obstacles: [], decorations: [] };
        // One obstacle per inset cell guarantees clearance even across chunk borders.
        for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
            const gx = cx * 2 + i, gy = cy * 2 + j;
            const density = .28 + Math.sin(gx * .7 + gy * .4) * .07;
            if (forestHash(gx, gy, 1) > density) continue;
            const x = gx * CELL + 82 + forestHash(gx, gy, 2) * 92;
            const y = gy * CELL + 82 + forestHash(gx, gy, 3) * 92;
            if (Math.hypot(x, y) < 260 || onForestPath(x, y, 72)) continue;
            const kind = forestHash(gx, gy, 4) < .74 ? 'tree' : 'rock';
            const scale = .85 + forestHash(gx, gy, 5) * .3;
            chunk.obstacles.push({ id: `${gx}:${gy}`, kind, x, y, radius: (kind === 'tree' ? 20 : 30) * scale, scale, variant: Math.floor(forestHash(gx, gy, 6) * 3) });
        }
        for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
            const gx = cx * 8 + i, gy = cy * 8 + j, value = forestHash(gx, gy, 10);
            if (value < .27) continue;
            const x = gx * 64 + 10 + forestHash(gx, gy, 11) * 44;
            const y = gy * 64 + 10 + forestHash(gx, gy, 12) * 44;
            const path = onForestPath(x, y);
            chunk.decorations.push({ x, y, kind: path ? 'pebbles' : value > .93 ? 'bush' : value > .78 ? 'flowers' : 'grass', scale: .7 + forestHash(gx, gy, 13) * .6, variant: Math.floor(forestHash(gx, gy, 14) * 3) });
        }
        this.chunks.set(key, chunk);
        if (this.chunks.size > 160) this.chunks.delete(this.chunks.keys().next().value!);
        return chunk;
    }
    visible(left: number, top: number, right: number, bottom: number) {
        const out: ForestChunk[] = [];
        for (let y = Math.floor(top / TERRAIN_CHUNK); y <= Math.floor(bottom / TERRAIN_CHUNK); y++)
            for (let x = Math.floor(left / TERRAIN_CHUNK); x <= Math.floor(right / TERRAIN_CHUNK); x++) out.push(this.chunk(x, y));
        return out;
    }
    nearby(x: number, y: number, radius: number): ForestObstacle[] {
        const out: ForestObstacle[] = [];
        for (const chunk of this.visible(x - radius - 36, y - radius - 36, x + radius + 36, y + radius + 36))
            for (const o of chunk.obstacles) if (Math.abs(o.x - x) <= radius + o.radius && Math.abs(o.y - y) <= radius + o.radius) out.push(o);
        return out;
    }
    clear(x: number, y: number, radius: number) {
        return this.nearby(x, y, radius).every(o => Math.hypot(x - o.x, y - o.y) >= radius + o.radius + .1);
    }
    /** Find a reachable placement outside solid footprints, without altering the map. */
    freePoint(x: number, y: number, radius: number): Point {
        if (this.clear(x, y, radius)) return { x, y };
        for (let ring = 1; ring <= 32; ring++) for (let i = 0; i < 16; i++) {
            const angle = i * Math.PI / 8, px = x + Math.cos(angle) * ring * 12, py = y + Math.sin(angle) * ring * 12;
            if (this.clear(px, py, radius)) return { x: px, y: py };
        }
        // Inset cells always leave their boundaries open, even if a caller starts inside a rock.
        return { x: Math.round(x / CELL) * CELL, y: Math.round(y / CELL) * CELL };
    }
    /** Earliest circle/segment contact. Sweeps prevent fast knockback tunnelling. */
    private contact(x: number, y: number, dx: number, dy: number, radius: number, obstacles: ForestObstacle[]) {
        let fraction = 1;
        let obstacle: ForestObstacle | undefined;
        const a = dx * dx + dy * dy;
        if (a < 1e-12) return { fraction, obstacle };
        for (const o of obstacles) {
            const px = x - o.x, py = y - o.y, r = radius + o.radius + .15;
            const b = px * dx + py * dy, c = px * px + py * py - r * r;
            if (b >= 0) continue;
            const discriminant = b * b - a * c;
            if (discriminant < 0) continue;
            const t = Math.max(0, (-b - Math.sqrt(discriminant)) / a);
            if (t < fraction) { fraction = t; obstacle = o; }
        }
        return { fraction, obstacle };
    }
    move(body: Point, dx: number, dy: number, radius: number, slide = true) {
        const obstacles = this.nearby(body.x + dx / 2, body.y + dy / 2, Math.hypot(dx, dy) / 2 + radius + 1);
        let blocked = false;
        // Repair tiny penetration introduced by rounding, including a zero-length move.
        for (const o of obstacles) {
            const nx = body.x - o.x, ny = body.y - o.y, d = Math.hypot(nx, ny), r = radius + o.radius + .2;
            if (d < r) { body.x = o.x + (d ? nx / d : 1) * r; body.y = o.y + (d ? ny / d : 0) * r; }
        }
        for (let pass = 0; pass < 3; pass++) {
            const hit = this.contact(body.x, body.y, dx, dy, radius, obstacles);
            body.x += dx * hit.fraction; body.y += dy * hit.fraction;
            if (!hit.obstacle) break;
            blocked = true;
            if (!slide) break;
            const o = hit.obstacle, d = Math.hypot(body.x - o.x, body.y - o.y) || 1;
            const nx = (body.x - o.x) / d, ny = (body.y - o.y) / d;
            dx *= 1 - hit.fraction; dy *= 1 - hit.fraction;
            const inward = Math.min(0, dx * nx + dy * ny);
            dx -= inward * nx; dy -= inward * ny;
            if (Math.hypot(dx, dy) < .001) break;
        }
        return blocked;
    }
    chase(body: Point, target: Point, distance: number, radius: number, nav: ForestNavigation, dt: number, uid: number) {
        const dx = target.x - body.x, dy = target.y - body.y, length = Math.hypot(dx, dy);
        if (length < .01) return;
        let ux = dx / length, uy = dy / length;
        // Start steering only shortly before the actual body would hit a solid footprint.
        const look = Math.min(length, Math.max(12, Math.min(24, distance * 2)));
        const obstacles = this.nearby(body.x, body.y, look + radius + 2);
        const hit = this.contact(body.x, body.y, ux * look, uy * look, radius + 2, obstacles);
        // Once alongside a blocker, keep the chosen side until the direct route clears.
        // Otherwise a short lookahead would repeatedly alternate chase and avoidance.
        const previous = obstacles.find(o => o.id === nav.obstacle);
        const continuing = previous && this.contact(body.x, body.y, dx, dy, radius + 2, [previous]).obstacle;
        const o = continuing || hit.obstacle;
        if (o) {
            if (nav.obstacle !== o.id) {
                const cross = ux * (o.y - body.y) - uy * (o.x - body.x);
                nav.side = Math.abs(cross) < .01 ? (uid % 2 ? 1 : -1) : cross > 0 ? 1 : -1;
                nav.obstacle = o.id; nav.stuck = 0;
            }
            const travelled = Math.hypot(body.x - (nav.lastX ?? body.x), body.y - (nav.lastY ?? body.y));
            nav.stuck = travelled < distance * .15 ? (nav.stuck ?? 0) + dt : 0;
            if (nav.stuck > .75) { nav.side = -(nav.side ?? 1); nav.stuck = 0; }
            // Tangent plus outward bias gets past the obstacle without direction-flip jitter.
            const n = Math.hypot(body.x - o.x, body.y - o.y) || 1;
            const nx = (body.x - o.x) / n, ny = (body.y - o.y) / n, side = nav.side ?? 1;
            const outward = Math.max(0, (o.radius + radius + 4 - n) / 4);
            ux = -ny * side + nx * outward; uy = nx * side + ny * outward;
            const m = Math.hypot(ux, uy) || 1; ux /= m; uy /= m;
        } else { nav.obstacle = undefined; nav.stuck = 0; }
        nav.lastX = body.x; nav.lastY = body.y;
        this.move(body, ux * Math.min(distance, length), uy * Math.min(distance, length), radius);
    }
}
