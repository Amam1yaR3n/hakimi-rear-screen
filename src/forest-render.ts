import { TERRAIN_CHUNK, forestHash, forestPathX, forestPathY, type Forest, type ForestChunk, type ForestObstacle, type Point } from './terrain';

const ink = '#394739';
function ellipse(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, fill: string, stroke = '') {
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fillStyle = fill; c.fill();
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = 2; c.stroke(); }
}
function polygon(c: CanvasRenderingContext2D, points: number[][], fill: string, stroke = '') {
    c.beginPath(); points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fillStyle = fill; c.fill();
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = 2; c.stroke(); }
}
function line(c: CanvasRenderingContext2D, points: number[][], color: string, width = 2) {
    c.beginPath(); points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.strokeStyle = color; c.lineWidth = width; c.stroke();
}

export class ForestRenderer {
    private ground = new Map<string, HTMLCanvasElement>();
    private tile(chunk: ForestChunk) {
        const key = `${chunk.x},${chunk.y}`, old = this.ground.get(key);
        if (old) { this.ground.delete(key); this.ground.set(key, old); return old; }
        // A small bleed keeps filtered Canvas edges from opening seams while scrolling.
        const tile = document.createElement('canvas'); tile.width = tile.height = TERRAIN_CHUNK + 4;
        const c = tile.getContext('2d')!; c.translate(2 - chunk.x, 2 - chunk.y);
        c.fillStyle = '#81976c'; c.fillRect(chunk.x - 2, chunk.y - 2, TERRAIN_CHUNK + 4, TERRAIN_CHUNK + 4);
        c.lineCap = 'round'; c.lineJoin = 'round';
        // World-space grass patches continue across tile borders.
        for (let gy = Math.floor((chunk.y - 150) / 128); gy <= (chunk.y + TERRAIN_CHUNK + 150) / 128; gy++)
            for (let gx = Math.floor((chunk.x - 150) / 128); gx <= (chunk.x + TERRAIN_CHUNK + 150) / 128; gx++) {
                const h = forestHash(gx, gy, 23);
                ellipse(c, gx * 128 + 20, gy * 128 + 55, 45 + h * 65, 24 + h * 35, h > .5 ? '#899e7238' : '#6e875d30');
            }
        const path = (vertical: boolean, color: string, width: number) => {
            c.beginPath();
            const start = Math.floor(((vertical ? chunk.y : chunk.x) - 80) / 16) * 16;
            const end = (vertical ? chunk.y : chunk.x) + TERRAIN_CHUNK + 80;
            for (let v = start; v <= end; v += 16) {
                const x = vertical ? forestPathX(v) : v, y = vertical ? v : forestPathY(v);
                if (v === start) c.moveTo(x, y); else c.lineTo(x, y);
            }
            c.strokeStyle = color; c.lineWidth = width; c.stroke();
        };
        for (const vertical of [false, true]) {
            path(vertical, '#758761', vertical ? 66 : 80);
            path(vertical, '#a79e76', vertical ? 54 : 68);
            path(vertical, '#b4aa803f', vertical ? 34 : 46);
        }
        // Decorations stay inside their source cells, with small transparent edge bleed.
        for (const d of chunk.decorations) {
            c.save(); c.translate(d.x, d.y); c.scale(d.scale, d.scale);
            if (d.kind === 'grass') {
                ellipse(c, 0, 1, 7, 2, '#536e4920');
                line(c, [[-5,0],[-7,-5]], '#647e53', 1.5);
                line(c, [[0,1],[-1,-7],[2,-4]], '#708b5a', 1.5);
                line(c, [[3,0],[7,-4]], '#647e53', 1.5);
            } else if (d.kind === 'pebbles') {
                ellipse(c, -3, 0, 3, 1.6, '#8f8c6c'); ellipse(c, 4, 2, 1.6, 1, '#cbc19a');
            } else if (d.kind === 'flowers') {
                for (let i = 0; i < 3; i++) {
                    const x = i * 5 - 5, y = (i % 2) * 4;
                    line(c, [[x,y],[x-1,y-5]], '#58754d', 1.4);
                    ellipse(c, x-1, y-6, 2.4, 1.8, d.variant === 0 ? '#e3dcb0' : d.variant === 1 ? '#c8b2a2' : '#b5c3cf');
                    ellipse(c, x-1, y-6, .7, .7, '#b39a57');
                }
            } else {
                ellipse(c, 0, 2, 12, 4, '#506a4730');
                ellipse(c, -5, -3, 7, 5, '#6d8959'); ellipse(c, 4, -4, 8, 6, '#718e5d');
                ellipse(c, -1, -7, 6, 4, '#7e9865');
            }
            c.restore();
        }
        this.ground.set(key, tile);
        if (this.ground.size > 40) this.ground.delete(this.ground.keys().next().value!);
        return tile;
    }
    drawGround(c: CanvasRenderingContext2D, forest: Forest, ox: number, oy: number, width: number, height: number) {
        const chunks = forest.visible(-ox - 2, -oy - 2, width - ox + 2, height - oy + 2);
        for (const chunk of chunks) c.drawImage(this.tile(chunk), chunk.x + ox - 2, chunk.y + oy - 2);
    }
    shadow(c: CanvasRenderingContext2D, o: ForestObstacle, ox: number, oy: number) {
        c.save(); c.translate(o.x + ox, o.y + oy); c.scale(o.scale, o.scale);
        if (o.kind === 'tree') {
            ellipse(c, 12, 2, 41, 13, '#30482f22'); ellipse(c, 3, 1, 22, 7, '#293d3034');
        } else ellipse(c, 6, 3, 34, 12, '#293d3030');
        c.restore();
    }
    obstacle(c: CanvasRenderingContext2D, o: ForestObstacle, ox: number, oy: number, player: Point) {
        c.save(); c.translate(o.x + ox, o.y + oy); c.scale(o.scale, o.scale); c.lineJoin = 'round'; c.lineCap = 'round';
        if (o.kind === 'rock') {
            polygon(c, [[-31,0],[-28,-20],[-12,-36],[12,-32],[29,-17],[31,1],[13,9],[-13,7]], '#7c8274', ink);
            polygon(c, [[-28,-20],[-12,-36],[12,-32],[4,-16],[-12,-10]], '#a5aa94');
            polygon(c, [[4,-16],[12,-32],[29,-17],[31,1],[13,9]], '#687364');
            line(c, [[-23,1],[-9,4],[3,1]], '#b0b39a', 2);
            ellipse(c, -18, -9, 9, 3, '#78905d'); ellipse(c, -9, -13, 5, 3, '#879e69');
        } else {
            // Solid footprint stays visible even when the canopy fades for the player.
            polygon(c, [[-18,2],[-10,-12],[-8,-53],[9,-54],[11,-12],[20,3],[5,5],[-1,1],[-8,5]], '#82714e', ink);
            polygon(c, [[-8,-52],[-2,-53],[-3,-8],[-11,1],[-14,1],[-8,-12]], '#a38e60');
            line(c, [[5,-45],[3,-30],[7,-17]], '#635d43');
            const px = (player.x - o.x) / o.scale, py = (player.y - o.y) / o.scale;
            const overlapX = Math.max(0, Math.min(1, (80 - Math.abs(px)) / 20));
            const overlapY = Math.max(0, Math.min(1, (py + 160) / 25, (24 - py) / 20));
            c.globalAlpha *= 1 - .72 * overlapX * overlapY;
            const dark = ['#496548','#456147','#526b45'][o.variant];
            const mid = ['#5c7a50','#567452','#647d4f'][o.variant];
            const light = ['#78935d','#739163','#829b60'][o.variant];
            ellipse(c, 0, -62, 53, 39, dark, ink);
            ellipse(c, -30, -70, 27, 27, mid, ink);
            ellipse(c, 30, -75, 28, 30, dark, ink);
            ellipse(c, 0, -97, 40, 35, mid, ink);
            // Interior lobes overlap outlines to keep the crown a single readable mass.
            ellipse(c, -15, -82, 28, 26, mid);
            ellipse(c, 12, -79, 30, 28, mid);
            ellipse(c, -12, -108, 26, 17, light);
            ellipse(c, -34, -78, 15, 10, light);
            line(c, [[16,-109],[26,-103],[30,-92]], '#89a069', 2.5);
            line(c, [[-9,-55],[1,-51],[14,-55]], dark, 3);
            if (o.variant === 2) for (const [x,y] of [[-26,-87],[19,-72],[5,-104]]) ellipse(c,x,y,3,3,'#bd9970');
        }
        c.restore();
    }
}
