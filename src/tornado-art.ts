/** Procedural Canvas artwork; all motion and debris are visual only. */
export function drawTornado(c: CanvasRenderingContext2D, radius: number, age: number, life: number, evolved: boolean, seed: number) {
    const clamp = (v: number) => Math.max(0, Math.min(1, v));
    const grow = 1 - Math.pow(1 - clamp(age / .32), 3);
    const fade = clamp(life / .48);
    const phase = age * (evolved ? 8.5 : 7) + seed * 2.3;
    const bend = (h: number) => Math.sin(phase * .42 - h * 2.8) * (.025 + h * h * .11);
    const width = (h: number) => .095 + Math.pow(h, .85) * (evolved ? .82 : .73);
    const height = (h: number) => .57 - h * 1.24;
    c.save(); c.scale(radius, radius);
    c.globalAlpha *= clamp(age / .12) * fade;
    c.lineCap = 'round'; c.lineJoin = 'round';

    // Ground contact stays low and broad as the funnel rises from it.
    c.save(); c.globalAlpha *= .23;
    c.fillStyle = '#526f6b'; c.beginPath(); c.ellipse(0, .58, .67, .17, 0, 0, Math.PI * 2); c.fill();
    c.restore();
    for (let i = 0; i < 3; i++) {
        c.beginPath();
        c.ellipse(0, .57, .38 + i * .16, .095 + i * .032, 0, phase + i * 2, phase + i * 2 + 2.6);
        c.strokeStyle = i === 1 ? '#ecdfb584' : '#a5bab077'; c.lineWidth = .025 + i * .008; c.stroke();
    }

    c.save(); c.translate(0, .57); c.scale(.48 + grow * .52, grow * (.8 + fade * .2)); c.translate(0, -.57);
    c.scale(.55 + fade * .45, 1);

    // One continuous helix, split at the silhouette into rear and front faces.
    const ribbon = (front: boolean, gold: boolean, offset: number) => {
        const turns = evolved ? 3.6 : 3.1, samples = 112;
        const point = (h: number) => {
            const a = h * Math.PI * 2 * turns - phase + offset;
            return { x: bend(h) + Math.cos(a) * width(h), y: height(h) + Math.sin(a) * (.035 + h * .12), front: Math.sin(a) >= 0 };
        };
        let start = 0;
        while (start < samples) {
            const visible = point(start / samples).front === front;
            let end = start + 1;
            while (end < samples && (point(end / samples).front === front) === visible) end++;
            if (visible) {
                const thickness = gold ? .035 : front ? .083 : .065;
                c.beginPath();
                for (let j = start; j <= end; j++) {
                    const p = point(j / samples), y = p.y - thickness * (.45 + j / samples);
                    if (j === start) c.moveTo(p.x, y); else c.lineTo(p.x, y);
                }
                for (let j = end; j >= start; j--) {
                    const p = point(j / samples); c.lineTo(p.x, p.y + thickness * (.45 + j / samples));
                }
                c.closePath();
                c.fillStyle = gold ? (front ? '#efd087dd' : '#b5965966') : front ? '#deefedce' : '#689ba17a'; c.fill();
                c.strokeStyle = gold ? '#987b5044' : '#446f7555'; c.lineWidth = .012; c.stroke();
                if (front) {
                    c.beginPath();
                    for (let j = start; j <= end; j++) {
                        const p = point(j / samples), y = p.y - thickness * (.3 + j / samples) + .012;
                        if (j === start) c.moveTo(p.x, y); else c.lineTo(p.x, y);
                    }
                    c.strokeStyle = gold ? '#fff1bde6' : '#f5fff5d9'; c.lineWidth = gold ? .012 : .021; c.stroke();
                }
            }
            start = end;
        }
    };
    const debris = (front: boolean) => {
        const count = evolved ? 9 : 6;
        for (let i = 0; i < count; i++) {
            const progress = age * (.22 + i % 3 * .035) + i / count + seed * .17;
            const h = progress - Math.floor(progress);
            const a = phase * (1 + i % 2 * .13) + i * 2.4;
            if ((Math.sin(a) >= 0) !== front) continue;
            const orbit = width(h) + .09 + h * .1;
            c.save(); c.globalAlpha *= Math.sin(h * Math.PI) * .85;
            c.translate(bend(h) + Math.cos(a) * orbit, height(h) + Math.sin(a) * (.08 + h * .18));
            c.rotate(a + i); c.scale(.65 + Math.abs(Math.sin(a)) * .35, 1);
            if (i % 3 === 0) {
                c.beginPath(); c.moveTo(-.04, 0); c.quadraticCurveTo(0, -.05, .045, 0); c.quadraticCurveTo(0, .035, -.04, 0);
                c.fillStyle = '#91a66c'; c.fill();
                c.strokeStyle = '#567663'; c.lineWidth = .009; c.beginPath(); c.moveTo(-.03, 0); c.lineTo(.035, 0); c.stroke();
            } else {
                c.fillStyle = '#f4e9cc'; c.strokeStyle = '#867f6d'; c.lineWidth = .008;
                c.beginPath(); c.moveTo(-.035, -.045); c.lineTo(.03, -.036); c.lineTo(.039, .044); c.lineTo(-.026, .036); c.closePath(); c.fill(); c.stroke();
                c.strokeStyle = '#a4a495'; c.beginPath(); c.moveTo(-.017, -.016); c.lineTo(.016, -.012); c.moveTo(-.014, .006); c.lineTo(.02, .01); c.stroke();
            }
            c.restore();
        }
    };
    debris(false); ribbon(false, false, 0);
    if (evolved) { ribbon(false, true, .7); ribbon(false, true, Math.PI + .7); }

    // Translucent body connects the bands while preserving enemy silhouettes.
    c.beginPath();
    for (let i = 0; i <= 20; i++) {
        const h = i / 20, x = bend(h) - width(h), y = height(h);
        if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    for (let i = 20; i >= 0; i--) { const h = i / 20; c.lineTo(bend(h) + width(h), height(h)); }
    c.closePath(); c.fillStyle = '#b4d5d54d'; c.fill();
    ribbon(true, false, 0);

    // Rolling cloud cap: darker hollow, rear rim, then individually moving front lobes.
    const capX = bend(1), capW = width(1);
    c.beginPath(); c.ellipse(capX, -.68, capW, .19, 0, 0, Math.PI * 2);
    c.fillStyle = '#799fa5ad'; c.fill(); c.strokeStyle = '#cfe4dfcc'; c.lineWidth = .045; c.stroke();
    c.beginPath(); c.ellipse(capX, -.69, capW * .69, .10, 0, 0, Math.PI * 2);
    c.fillStyle = '#4e7a8159'; c.fill();
    for (let i = 0; i < 7; i++) {
        const a = phase * .7 + i * Math.PI * 2 / 7;
        const depth = Math.sin(a);
        if (depth < -.3) continue;
        c.beginPath(); c.ellipse(capX + Math.cos(a) * capW * .82, -.67 + depth * .12, .17 + depth * .025, .095 + Math.sin(a + phase) * .012, -.18 * Math.cos(a), 0, Math.PI * 2);
        c.fillStyle = '#deeeecc9'; c.fill();
        c.strokeStyle = '#f5fff2b0'; c.lineWidth = .018; c.stroke();
    }
    if (evolved) { ribbon(true, true, .7); ribbon(true, true, Math.PI + .7); }
    debris(true);
    c.restore();

    // Loose wisps expand away from the narrowing funnel during its last half second.
    if (fade < 1) {
        for (let i = 0; i < 3; i++) {
            c.beginPath(); c.ellipse(0, .3 - i * .38, .25 + i * .2 + (1 - fade) * .3, .08 + i * .035, 0, phase + i, phase + i + 2.3);
            c.strokeStyle = '#deeeeaaa'; c.lineWidth = .023 * fade; c.stroke();
        }
    }
    c.restore();
}
