/** Canvas-only cosmetic shapes; dimensions do not change combat hitboxes. */
export function drawBubbleGum(c: CanvasRenderingContext2D, time: number, index: number) {
    const pulse = Math.sin(time * 5 + index * 1.7);
    c.save(); c.scale(1 + pulse * .08, 1 - pulse * .06);
    // Short tapered sugar thread stays local to each satellite, never joining an orbit ring.
    c.beginPath(); c.moveTo(-8, -4); c.bezierCurveTo(-14, -2, -20, 5 + pulse * 2, -25, 1);
    c.bezierCurveTo(-18, 8, -13, 5, -8, 4); c.fillStyle = '#ee9ecb85'; c.fill();
    c.beginPath(); c.arc(0, 0, 12, 0, Math.PI * 2);
    c.fillStyle = '#f399cc66'; c.fill(); c.strokeStyle = '#985476'; c.lineWidth = 1.7; c.stroke();
    c.beginPath(); c.ellipse(1, 2, 6, 5, -.3, 0, Math.PI * 2);
    c.fillStyle = '#e97eae'; c.fill(); c.strokeStyle = '#ffd0e5'; c.lineWidth = 1; c.stroke();
    c.beginPath(); c.arc(0, 0, 8.5, Math.PI * 1.06, Math.PI * 1.62);
    c.strokeStyle = '#fff5ee'; c.lineWidth = 2.5; c.lineCap = 'round'; c.stroke();
    c.beginPath(); c.arc(0, 0, 9, .12, .8); c.strokeStyle = '#ffd5ed'; c.lineWidth = 1.5; c.stroke();
    c.restore();
}

export function drawMamboStage(c: CanvasRenderingContext2D, x: number, width: number, height: number, age: number) {
    const left = x - width / 2, right = x + width / 2;
    const beat = Math.pow(.5 + .5 * Math.cos(age * Math.PI * 6), 3);
    c.fillStyle = '#9560c014'; c.fillRect(left, 0, width, height);
    c.strokeStyle = '#c69ae0'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(left + 2, 0); c.lineTo(left + 2, height); c.moveTo(right - 2, 0); c.lineTo(right - 2, height); c.stroke();
    for (let i = 0; i < Math.ceil(height / 18); i++) {
        const y = i * 18, rhythm = .5 + .5 * Math.sin(i * .8 - age * 9);
        const length = Math.min(22, width * .15) * (.25 + rhythm * .4 + beat * .35);
        c.fillStyle = i % 3 === 0 ? '#eed184b3' : '#ba8ddb99';
        c.fillRect(left + 4, y, length, 4); c.fillRect(right - 4 - length, y, length, 4);
    }
    for (let band = -1; band < Math.ceil(height / 145) + 1; band++) {
        const y = band * 145 + (age * 75) % 145;
        c.strokeStyle = '#cba2df45'; c.lineWidth = 1;
        for (let line = 0; line < 5; line++) {
            c.beginPath(); c.moveTo(left + width * .16, y + line * 6);
            c.bezierCurveTo(x - width * .15, y + line * 6 - 9 * beat, x + width * .15, y + line * 6 + 9 * beat, right - width * .16, y + line * 6); c.stroke();
        }
        c.save(); c.translate(x + Math.sin(band * 2.4 + age * 2) * width * .2, y + 15);
        c.rotate(Math.sin(age * 6 + band) * .12); c.scale(1 + beat * .16, 1 - beat * .08);
        c.font = 'bold 27px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.strokeStyle = '#594267'; c.lineWidth = 2.5; c.strokeText(band % 2 ? '♫' : '♪', 0, 0);
        c.fillStyle = band % 2 ? '#f2d48b' : '#dec0f0'; c.fillText(band % 2 ? '♫' : '♪', 0, 0); c.restore();
    }
    // Counterflow accents stay near the edges, leaving enemies readable in the center.
    c.fillStyle = '#f2d48b';
    for (let i = 0; i < Math.ceil(height / 100); i++) {
        const y = ((i * 100 - age * 65) % height + height) % height;
        for (const xx of [left + 8, right - 8]) { c.beginPath(); c.ellipse(xx, y, 2, 4, 0, 0, Math.PI * 2); c.fill(); }
    }
}
