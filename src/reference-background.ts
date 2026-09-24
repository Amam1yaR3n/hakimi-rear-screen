import { W, H } from './config';
import { screenView } from './screen-layout';

// Canvas artwork ported from 哈基米无双(1).html; no device frame or HUD.
export function createReferenceBackground(ctx: CanvasRenderingContext2D) {
    const TAU = Math.PI * 2, DP = W / 364;
    let clock = 0;
    const motes = Array.from({ length: 75 }, () => ({
        x: Math.random() * W, y: Math.random() * H, r: 2 + Math.random() * 7,
        v: .006 + Math.random() * .015, p: Math.random() * TAU,
    }));
    function bushGradient() {
        const gradient = ctx.createLinearGradient(0, -45, 0, 35);
        gradient.addColorStop(0, '#58bd74'); gradient.addColorStop(1, '#26965c');
        return gradient;
    }
    function E(x: number, y: number, rx: number, ry: number, fill: string) {
        ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fillStyle = fill; ctx.fill();
    }
    function noise(x: number, y: number, salt: number) {
        const value = Math.sin(x * 127.1 + y * 311.7 + salt * 74.7) * 43758.5453;
        return value - Math.floor(value);
    }
    function grass(x: number, y: number, z: number, sw: number) {
        ctx.save();
        ctx.translate(x,y);
        ctx.rotate(Math.sin(clock*.0015+x)*.07*(sw||1));
        ctx.scale(z||1,z||1);
        ctx.fillStyle='#5cb65b';
        ctx.beginPath();
        ctx.moveTo(-12,7);
        ctx.quadraticCurveTo(-12,-10,-5,-7);
        ctx.quadraticCurveTo(-1,-5,-1,4);
        ctx.quadraticCurveTo(1,-17,7,-13);
        ctx.quadraticCurveTo(12,-9,7,5);
        ctx.quadraticCurveTo(15,-5,19,0);
        ctx.quadraticCurveTo(21,8,8,9);
        ctx.lineTo(-12,7);
        ctx.fill();
        ctx.restore();
    }
    function bush(x: number, y: number, z: number) {
        ctx.save();
        ctx.translate(x,y);
        ctx.scale(z,z);
        ctx.fillStyle=bushGradient();
        ctx.beginPath();
        ctx.moveTo(-75,31);
        ctx.quadraticCurveTo(-68,-18,-39,-6);
        ctx.quadraticCurveTo(-42,-48,-8,-35);
        ctx.quadraticCurveTo(10,-67,35,-38);
        ctx.quadraticCurveTo(72,-49,72,-8);
        ctx.quadraticCurveTo(99,4,75,32);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }
    function flower(x: number, y: number, z: number) {
        ctx.save(); ctx.translate(x, y); ctx.rotate(clock * .00015); ctx.scale(z, z);
        for (let i = 0; i < 5; i++) {
            ctx.save(); ctx.rotate(i * TAU / 5); E(0, -8, 5, 8, '#fffdf1'); ctx.restore();
        }
        E(0, 0, 4, 4, '#ffd55b'); ctx.restore();
    }
    function crate(x: number, y: number, z: number) {
        ctx.save();
        ctx.translate(x,y);
        ctx.scale(z,z);
        ctx.fillStyle='#bd794b';
        ctx.strokeStyle='#8f5737';
        ctx.lineWidth=3;
        ctx.beginPath();
        ctx.moveTo(-32,-25);
        ctx.lineTo(0,-42);
        ctx.lineTo(32,-25);
        ctx.lineTo(32,26);
        ctx.lineTo(0,43);
        ctx.lineTo(-32,26);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.shadowColor='transparent';
        ctx.beginPath();
        ctx.moveTo(-32,-25);
        ctx.lineTo(0,-7);
        ctx.lineTo(32,-25);
        ctx.moveTo(0,-7);
        ctx.lineTo(0,43);
        ctx.moveTo(-30,-7);
        ctx.lineTo(0,10);
        ctx.lineTo(30,-7);
        ctx.moveTo(-30,10);
        ctx.lineTo(0,27);
        ctx.lineTo(30,10);
        ctx.stroke();
        ctx.restore();
    }
    function rock(x: number, y: number, z: number) {
        ctx.save();
        ctx.translate(x,y);
        ctx.scale(z,z);
        ctx.fillStyle='#919a9c';
        ctx.strokeStyle='#70797c';
        ctx.lineWidth=3;
        ctx.beginPath();
        ctx.moveTo(-24,19);
        ctx.lineTo(-27,-13);
        ctx.quadraticCurveTo(-18,-34,3,-37);
        ctx.quadraticCurveTo(23,-28,27,-10);
        ctx.lineTo(25,22);
        ctx.quadraticCurveTo(3,35,-24,19);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-24,-13);
        ctx.lineTo(2,6);
        ctx.lineTo(26,-10);
        ctx.moveTo(2,6);
        ctx.lineTo(2,31);
        ctx.stroke();
        ctx.restore();
    }

    return {
        background(time: number) {
            clock = time * 1000;
            ctx.save();
            // Create gradients under the current DPR transform, including after resize.
            const base = ctx.createLinearGradient(0, 0, W, H);
            base.addColorStop(0, '#b6e47a'); base.addColorStop(.48, '#d8ef99'); base.addColorStop(1, '#a4da6f');
            const glow = ctx.createRadialGradient(W * .55, H * .45, 10, W * .62, H * .46, W * .62);
            glow.addColorStop(0, '#f2ffc766'); glow.addColorStop(1, '#4fb57400');
            ctx.fillStyle = base; ctx.fillRect(screenView.left, screenView.top, screenView.width, screenView.height);
            ctx.fillStyle = glow; ctx.fillRect(screenView.left, screenView.top, screenView.width, screenView.height);
            for (const m of motes) {
                ctx.globalAlpha = .08 + .07 * Math.sin(clock * .002 + m.p);
                E(screenView.left + (m.x / W * screenView.width + clock * m.v) % screenView.width, screenView.top + m.y / H * screenView.height + Math.sin(clock * .001 + m.p) * 9, m.r, m.r, '#58a95d');
            }
            ctx.restore();
        },
        decorations(ox: number, oy: number) {
            const cell = 74 * DP, pad = 42 * DP;
            ctx.save(); ctx.translate(ox, oy);
            ctx.lineCap = 'round'; ctx.lineJoin = 'round';
            for (let gx = Math.floor((screenView.left - ox - pad) / cell); gx <= Math.ceil((screenView.right - ox + pad) / cell); gx++) {
                for (let gy = Math.floor((screenView.top - oy - pad) / cell); gy <= Math.ceil((screenView.bottom - oy + pad) / cell); gy++) {
                    const x = (gx + .12 + noise(gx, gy, 1) * .76) * cell;
                    const y = (gy + .12 + noise(gx, gy, 2) * .76) * cell;
                    const n = noise(gx, gy, 3), z = .46 + noise(gx, gy, 4) * .22;
                    grass(x, y, z, 1);
                    if (n > .95) bush(x + 18 * DP, y - 6 * DP, .62);
                    else if (n > .90) rock(x + 15 * DP, y + 9 * DP, .58);
                    else if (n > .85) crate(x - 14 * DP, y + 8 * DP, .52);
                    else if (n > .70) flower(x + 12 * DP, y - 10 * DP, .55);
                }
            }
            ctx.restore();
        },
    };
}
