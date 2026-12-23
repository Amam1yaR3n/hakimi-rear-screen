// Shared by ability icons and projectiles; local tip radius matches the old visual scale.
const silhouette = new Path2D();
for (let blade = 0; blade < 4; blade++) {
    const angle = blade * Math.PI / 2;
    const point = (x: number, y: number) => [x * Math.cos(angle) - y * Math.sin(angle), x * Math.sin(angle) + y * Math.cos(angle)] as const;
    const start = point(0, -21.22);
    if (blade === 0) silhouette.moveTo(...start);
    silhouette.bezierCurveTo(...point(5, -17), ...point(7, -11), ...point(7, -7));
    silhouette.quadraticCurveTo(...point(11, -3), ...point(21.22, 0));
}
silhouette.closePath();
silhouette.moveTo(3.2, 0);
silhouette.arc(0, 0, 3.2, 0, Math.PI * 2);

export function drawShuriken(c: CanvasRenderingContext2D, evolved: boolean) {
    c.save();
    c.lineJoin = 'round'; c.lineWidth = 1.1;
    c.fillStyle = evolved ? '#dce7eb' : '#101317';
    c.fill(silhouette, 'evenodd');
    c.strokeStyle = evolved ? '#f5fafb' : '#808b91';
    c.stroke(silhouette);
    c.lineWidth = .9;
    for (let blade = 0; blade < 4; blade++) {
        c.beginPath(); c.moveTo(.8, -18);
        c.bezierCurveTo(4, -12, 5, -7, 2.8, -4.2);
        c.quadraticCurveTo(7, -7, .8, -18);
        c.fillStyle = evolved ? '#899eae' : '#465059'; c.fill();
        c.beginPath(); c.moveTo(.8, -18);
        c.bezierCurveTo(4, -12, 5, -7, 2.8, -4.2); c.stroke();
        c.rotate(Math.PI / 2);
    }
    if (evolved) {
        // A small champagne inlay provides warmth without gilding the blades.
        c.beginPath(); c.arc(0, 0, 4.5, 0, Math.PI * 2);
        c.strokeStyle = '#c5ad78'; c.lineWidth = 1.2; c.stroke();
    }
    c.restore();
}

/** Short visual wake, scaled by actual instantaneous speed; no extra collision area. */
export function drawShurikenWake(c: CanvasRenderingContext2D, radius: number, heading: number, angle: number, speed: number, evolved: boolean) {
    c.save(); c.rotate(heading);
    const length = radius * Math.min(2.5, speed * .008);
    c.strokeStyle = evolved ? '#dcecf4' : '#b6c8d2'; c.lineCap = 'round';
    for (const side of [-1, 1]) {
        c.save(); c.globalAlpha *= evolved ? .42 : .28;
        c.beginPath(); c.moveTo(-radius * .65, side * radius * .38);
        c.quadraticCurveTo(-radius - length * .4, side * radius * .65, -radius - length, side * radius * .25);
        c.lineWidth = evolved ? 2.4 : 1.5; c.stroke(); c.restore();
    }
    c.restore();
    c.save(); c.rotate(angle); c.globalAlpha *= evolved ? .48 : .24;
    c.strokeStyle = evolved ? '#e7f0f5' : '#c3d3da'; c.lineWidth = evolved ? 1.7 : 1;
    for (let i = 0; i < 2; i++) {
        c.beginPath(); c.arc(0, 0, radius * 1.08, i * Math.PI + .15, i * Math.PI + .85); c.stroke();
    }
    c.restore();
}
