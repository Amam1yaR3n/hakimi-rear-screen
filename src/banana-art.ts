/** Canvas-only banana artwork. All dimensions are presentation-only. */
export function drawBanana(c: CanvasRenderingContext2D, evolved: boolean) {
    c.lineJoin = 'round'; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-6, -6);
    c.bezierCurveTo(-4, 2, 3, 4, 8, -2);
    c.bezierCurveTo(5, evolved ? 11 : 9, -8, 10, -6, -6);
    c.closePath(); c.fillStyle = evolved ? '#f5bf32' : '#ebce68'; c.fill();
    c.strokeStyle = '#68502e'; c.lineWidth = 1.5; c.stroke();
    c.beginPath(); c.moveTo(-4, -1); c.quadraticCurveTo(-1, 7, 5, 3);
    c.strokeStyle = evolved ? '#fff0a1' : '#fff0bc'; c.lineWidth = evolved ? 2.3 : 1.6; c.stroke();
    c.beginPath(); c.moveTo(-6, -5); c.lineTo(-5, -8);
    c.strokeStyle = '#725030'; c.lineWidth = 2.3; c.stroke();
    c.beginPath(); c.moveTo(7, -1); c.lineTo(8, -2); c.lineWidth = 1.7; c.stroke();
}

export function drawBananaFlight(c: CanvasRenderingContext2D, radius: number, heading: number, age: number, speed: number, evolved: boolean) {
    const spin = age * (evolved ? 27 : 17), scale = radius / 5;
    c.save(); c.rotate(heading); c.scale(scale, scale);
    // Reconstruct short past poses without allocating particles or changing the flight path.
    const ghosts = evolved ? 2 : 1;
    for (let i = ghosts; i >= 1; i--) {
        const delay = i * .018;
        if (age < delay) continue;
        c.save(); c.translate(-Math.min(speed * delay / scale, i * 13), 0);
        c.rotate(spin - delay * (evolved ? 27 : 17));
        c.globalAlpha *= evolved ? .24 / i : .14;
        drawBanana(c, evolved); c.restore();
    }
    c.save(); c.rotate(spin); c.scale(evolved ? 1.12 : 1, evolved ? 1.12 : 1);
    drawBanana(c, evolved); c.restore();
    if (evolved) {
        c.rotate(spin); c.globalAlpha *= .65; c.strokeStyle = '#f5d56b'; c.lineWidth = 1.5;
        for (let i = 0; i < 2; i++) {
            c.beginPath(); c.arc(0, 0, 12, i * Math.PI + .2, i * Math.PI + 1.25); c.stroke();
        }
    }
    c.restore();
}
