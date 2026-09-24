import { drawTruckArtwork } from './truck-art';

/** Three sprites, with the horizontal view mirrored. Combat stays 150 × 65. */
export function drawTruck(c: CanvasRenderingContext2D, x: number, y: number, dx: number, dy: number, scale: number, time: number, evolved = false, age = 1) {
    const ink = '#344a47';
    const poly = (points: number[][], fill: string, stroke = ink) => {
        c.beginPath(); points.forEach(([px,py], i) => i ? c.lineTo(px,py) : c.moveTo(px,py)); c.closePath(); c.fillStyle = fill; c.fill();
        if (stroke) { c.strokeStyle = stroke; c.lineWidth = 2; c.stroke(); }
    };
    const box = (bx: number, by: number, w: number, h: number, fill: string, stroke = ink) => {
        c.beginPath(); c.roundRect(bx, by, w, h, 2); c.fillStyle = fill; c.fill();
        if (stroke) { c.strokeStyle = stroke; c.lineWidth = 2; c.stroke(); }
    };
    const line = (x1: number, y1: number, x2: number, y2: number, color = ink, width = 2) => {
        c.beginPath(); c.moveTo(x1,y1); c.lineTo(x2,y2); c.strokeStyle = color; c.lineWidth = width; c.stroke();
    };
    const wheel = (wx: number, wy: number) => {
        c.fillStyle = '#273633'; c.beginPath(); c.ellipse(wx, wy, 11, 13, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#89998c'; c.beginPath(); c.ellipse(wx, wy, 5, 7, 0, 0, Math.PI * 2); c.fill();
        const a = time * 24;
        line(wx + Math.cos(a)*4, wy + Math.sin(a)*5, wx-Math.cos(a)*4, wy-Math.sin(a)*5, '#d5decb', 1.5);
    };
    c.save(); c.translate(x, y); c.scale(scale, scale); c.lineJoin = 'round';
    // Exhaust and shadows stay on the ground while the suspension moves above them.
    c.fillStyle = '#293f3433'; c.beginPath(); c.ellipse(5, 6, dx ? 81 : 37, dx ? 24 : 76, 0, 0, Math.PI * 2); c.fill();
    for (let i=0;i<(evolved ? 6 : 3);i++) {
        const age = (time * 2.4 + i / (evolved ? 6 : 3)) % 1;
        c.fillStyle = `rgba(177,165,129,${(1-age)*.22})`; c.beginPath();
        c.ellipse(-dx*(83+age*35), -dy*(83+age*35)+4, 5+age*8, 3+age*5, 0, 0, Math.PI*2); c.fill();
    }
    if (evolved) {
        // Discrete tire puffs and body trim distinguish a convoy without an extra damage lane.
        for (const side of [-1, 1]) {
            const pulse = (time * 4 + (side > 0 ? .5 : 0)) % 1;
            c.fillStyle = `rgba(210,197,157,${(1-pulse)*.25})`; c.beginPath();
            c.ellipse(-dx*(48+pulse*16)-dy*side*26, -dy*(48+pulse*16)+dx*side*26, 4+pulse*7, 3+pulse*4, 0, 0, Math.PI*2); c.fill();
        }
    }
    c.translate(0, -Math.abs(Math.sin(time*24))*(evolved ? 1.5 : .8));
    const drawn = drawTruckArtwork(c, dx, dy);
    if (!drawn) {
    if (dx) {
        c.save(); c.scale(dx > 0 ? 1 : -1, 1);
        wheel(-48, 12); wheel(48, 12);
        box(-72, -18, 142, 27, '#52706a');
        // Cargo box has a top plane, shaded side, and a raised rear wall.
        poly([[-74,-47],[23,-47],[32,-66],[-63,-66]], '#e0e4cf');
        poly([[-74,-47],[23,-47],[23,3],[-74,3]], '#bdcbb7');
        poly([[-74,-47],[-63,-66],[-63,-17],[-74,3]], '#8fa995');
        for (let i=-58;i<18;i+=13) line(i,-41,i,-2,'#95ad99',1.5);
        poly([[25,-41],[61,-41],[74,-18],[74,4],[25,4]], '#4e94a1');
        poly([[25,-41],[34,-59],[61,-59],[68,-43],[61,-41]], '#8cc1bd');
        poly([[61,-41],[68,-43],[78,-20],[74,-18]], '#397883');
        poly([[32,-35],[56,-35],[65,-19],[32,-19]], '#c5e4d5');
        line(48,-34,48,-20,'#659699');
        line(29,-14,29,0,'#397580'); line(34,-12,43,-12,'#d1e1cb',2);
        box(70,-9,7,7,'#fff0b0',''); box(-77,-6,5,8,'#ce7862','');
        box(70,2,10,5,'#d9dfca');
        wheel(-48, 12); wheel(48, 12);
        c.restore();
    } else if (dy > 0) {
        box(-35,-39,8,26,'#273633'); box(27,-39,8,26,'#273633');
        box(-35,46,8,22,'#273633'); box(27,46,8,22,'#273633');
        poly([[-28,-95],[28,-95],[28,4],[-28,4]], '#dbe1cb');
        poly([[28,-95],[34,-84],[34,17],[28,4]], '#91aa98');
        poly([[-28,4],[28,4],[34,17],[-34,17]], '#a9bfaa');
        for (let yy=-81;yy<0;yy+=14) line(-23,yy,23,yy,'#afbeaa',1.5);
        poly([[-31,10],[31,10],[34,32],[-34,32]], '#8bbeb6');
        box(-34,32,68,29,'#4b929f');
        poly([[-27,18],[27,18],[29,37],[-29,37]], '#c5e4d5');
        line(0,20,0,36,'#639696');
        box(-27,44,12,7,'#fff0b0',''); box(15,44,12,7,'#fff0b0','');
        box(-11,45,22,9,'#34595c'); line(-8,49,8,49,'#8fafaa');
        box(-36,59,72,7,'#cfdac7');
    } else {
        box(-35,-49,8,22,'#273633'); box(27,-49,8,22,'#273633');
        box(-35,45,8,24,'#273633'); box(27,45,8,24,'#273633');
        poly([[-30,-92],[30,-92],[34,-68],[-34,-68]], '#a0cec2');
        box(-34,-68,68,24,'#4e929e');
        box(-26,-86,52,12,'#c8e4d3');
        poly([[-29,-53],[29,-53],[29,35],[-29,35]], '#dce1cc');
        poly([[29,-53],[34,-43],[34,63],[29,35]], '#8da793');
        for (let yy=-40;yy<30;yy+=14) line(-24,yy,24,yy,'#b0bfaa',1.5);
        box(-29,35,58,29,'#afc1aa');
        line(0,38,0,61,'#738e7e'); line(-5,48,-5,56,'#e3e7d5'); line(5,48,5,56,'#e3e7d5');
        box(-31,59,9,6,'#cf775f',''); box(22,59,9,6,'#cf775f','');
        box(-34,66,68,6,'#cad5c3');
    }
    }
    if (evolved) {
        const flash = Math.max(0, 1 - age / .35);
        c.strokeStyle = '#e4d09b'; c.lineWidth = 2;
        c.beginPath();
        if (dx) { c.moveTo(-60, -38); c.lineTo(12, -38); }
        else { c.moveTo(-20, -44); c.lineTo(-20, 24); c.moveTo(20, -44); c.lineTo(20, 24); }
        c.stroke();
        if (flash > 0) { c.globalAlpha = flash * .5; c.fillStyle = '#efe4b4'; c.beginPath(); c.ellipse(dx*69, dy*61-5, 9, 6, 0, 0, Math.PI*2); c.fill(); }
    }
    c.restore();
}
