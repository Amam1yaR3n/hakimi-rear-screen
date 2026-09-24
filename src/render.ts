import { drawShuriken, drawShurikenWake } from './shuriken-art';
import { SkillEffects, easeOut, motionTail, strokePath } from './skill-fx';
import type { SkillEvent } from './skill-fx';
import { ForestRenderer } from './forest-render';
import { drawTruck } from './truck-render';
import { Leaderboard } from './leaderboard';
import { Interaction, canUseCharacter, REQUIRE_CHARACTER_INTERACTION } from './interaction';
import authorUrl from './assets/interaction/author.jpg';
import developmentUrl from './assets/interaction/development.jpg';
import type { CharacterId } from './config';
import { Game, SLASH_DURATION, CHICKEN_IMPACT, CHICKEN_DURATION, enemyCanMove, enemyIsAirborne } from './game';
import type { EliteHiss } from './game';
import { W, H, ANCHOR, ITEMS, ID, ELITE_HISS, NAIWA, NIULAI, KANGAROO, CHARACTERS, characterConfig } from './config';
import { characterSprite, spinosaurusSprite, playerAnimationSprite } from './sprites';
import { drawAbilityIcon } from './icons';
// Visual scale only; enemy collision radii and attack telegraphs stay unchanged.
const ENEMY_VISUAL_SCALE = .9;
export type Button = {
    x: number;
    y: number;
    w: number;
    h: number;
    action: string;
};
export class Renderer {
    private readonly forestRenderer = new ForestRenderer();
    private readonly skillEffects = new SkillEffects();
    private dustStep = 0;
    private footDust: { x: number; y: number; born: number; side: number }[] = [];
    laughLevel: (id: number, delay?: number) => number = () => 0;
    readonly interaction = new Interaction();
    readonly leaderboard = new Leaderboard();
    private rankScroll = 0;
    private rankImages = new Map<string, HTMLImageElement>();
    get rankViewport() {
        const s = this.modalScale;
        return { x: W / 2 - 262 * s, y: H / 2 - 154 * s, w: 520 * s, h: 310 * s };
    }
    rankContains(x: number, y: number) { const v = this.rankViewport; return x >= v.x && x <= v.x + v.w && y >= v.y && y <= v.y + v.h; }
    resetRank() { this.rankScroll = 0; this.hover = this.pressed = ""; }
    scrollRank(delta: number) { this.rankScroll = Math.max(0, Math.min(Math.max(0, this.leaderboard.rows.length * 58 - 310), this.rankScroll + delta / this.modalScale)); }
    private readonly authorImage = this.loadInteractionImage(authorUrl);
    private readonly developmentImage = this.loadInteractionImage(developmentUrl);
    private loadInteractionImage(url: string) { const image = new Image(); image.src = url; return image; }

    buttons: Button[] = [];
    hover = '';
    private detailsScroll = 0;
    private detailsMaxScroll = 0;
    private readonly detailsLocalViewport = { x: 326, y: 132, w: 520, h: 364 };
    private get modalScale() { return Math.min(1, W * .84 / 600, H * .82 / 470); }
    get detailsViewport() {
        const s = this.modalScale, v = this.detailsLocalViewport;
        return { x: W / 2 + (v.x - 588) * s, y: H / 2 + (v.y - 286) * s, w: v.w * s, h: v.h * s };
    }
    private uiOffset = { x: 0, y: 0 };
    private uiScale = 1;
    private centeredUI(draw: () => void) {
        this.uiScale = this.modalScale;
        this.uiOffset = { x: W / 2 - 588 * this.uiScale, y: H / 2 - 286 * this.uiScale };
        this.c.save();
        this.c.translate(this.uiOffset.x, this.uiOffset.y); this.c.scale(this.uiScale, this.uiScale);
        try { draw(); }
        finally { this.c.restore(); this.uiOffset = { x: 0, y: 0 }; this.uiScale = 1; }
    }
    volume = 1;
    get volumeTrack() {
        const s = this.modalScale;
        return { x: W / 2 - 180 * s, y: H / 2 + 4 * s, w: 360 * s, h: 44 * s };
    }
    private settingsPanel() {
        this.backdrop();
        this.box(316, 126, 545, 332, '#202a20', 18, '#566147');
        this.text('设置', 342, 165, 28, '#e9ead7', 'left', 800);
        this.closeButton(785, 143, 'settings:close');
        this.text(this.volume === 0 ? '静音' : Math.round(this.volume * 100) + '%', 588, 266, 22, '#e9ead7', 'center');
        this.box(408, 307, 360, 10, '#35432f', 5);
        if (this.volume > 0) this.box(408, 307, 360 * this.volume, 10, '#c1de7a', 5);
        this.ellipse(408 + 360 * this.volume, 312, 13, 13, '#c1de7a', '#566147', 2);
        this.poly([[365,306],[372,306],[380,299],[380,325],[372,318],[365,318]], '#dedfcd', '');
        const c = this.c;
        c.save(); c.strokeStyle = '#dedfcd'; c.lineWidth = 2;
        if (this.volume === 0) {
            this.line(385,307,393,317,'#dedfcd'); this.line(393,307,385,317,'#dedfcd');
        } else for (const r of [7,12]) { c.beginPath(); c.arc(380,312,r,-.8,.8); c.stroke(); }
        c.restore();
        this.button(446, 393, 284, 42, '能力与被动', 'settings:details', true);
    }
    private closeButton(x: number, y: number, action: string) {
        this.button(x, y, 52, 40, '×', action, true);
    }
    drawJoystick(stick: { x: number; y: number; dx: number; dy: number; radius: number } | undefined) {
        if (!stick) return;
        this.ellipse(stick.x, stick.y, stick.radius, stick.radius, '#202a2066', '#e9ead788', 2);
        this.ellipse(stick.x + stick.dx, stick.y + stick.dy, stick.radius * .4, stick.radius * .4, '#c1de7acc', '#e9ead7', 2);
    }
    pressed = '';
    private clock = 0;
    private modeAge = 0;
    private lastMode = '';
    private hp = 1;
    private xp = 0;
    private shake = 0;
    private notice = '';
    private noticeLife = 0;
    private chestLife = 0;
    private particles: { x: number; y: number; vx: number; vy: number; life: number; max: number; color: string; size: number }[] = [];
    effect(kind: string, x: number, y: number, skill?: SkillEvent) {
        if (skill) { this.skillEffects.receive(x, y, skill); return; }
        if (kind === 'reset') { this.skillEffects.reset(); this.particles = []; this.hp = 1; this.xp = 0; this.shake = this.noticeLife = this.dustStep = 0; this.footDust = []; this.lastMode = ''; this.chestLife = 0; return; }
        if (kind === 'elite') return;
        if (kind === 'chest') this.chestLife = .6;
        if (kind === 'bomb') this.shake = .22;
        if (kind === 'kangarooImpact') this.shake = Math.max(this.shake, .18);
        const count = kind === 'kangarooImpact' ? 22 : kind === 'kill' ? 7 : kind === 'hit' ? 3 : kind === 'xp' ? 3 : 12;
        const color = kind === 'kangarooImpact' ? '#e4c78d' : kind === 'critical' ? '#ffd35b' : kind === 'hit' ? '#fff6d5' : kind === 'heal' ? '#f6b8a8' : kind === 'xp' ? '#b9ee80' : kind === 'chest' ? '#ffe28b' : '#d9f4b1';
        for (let i = 0; i < count; i++) {
            const a = i / count * Math.PI * 2 + this.clock, speed = kind === 'kangarooImpact' ? 100 + i % 4 * 40 : kind === 'xp' ? 22 : 35 + i % 3 * 20;
            this.particles.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - 15, life: .38, max: .38, color, size: kind === 'kangarooImpact' ? 4 + i % 3 : kind === 'kill' ? 3 : 2 });
        }
        if (this.particles.length > 160) this.particles.splice(0, this.particles.length - 160);
    }
    private entrance(delay = 0) { return 1 - Math.pow(1 - Math.max(0, Math.min(1, (this.modeAge - delay) / .24)), 3); }

    message = '';
    best = 0;
    muted = false;
    constructor(public c: CanvasRenderingContext2D) { }
    box(x: number, y: number, w: number, h: number, color: string, r = 10, stroke = '') { const c = this.c; c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = color; c.fill(); if (stroke) {
        c.strokeStyle = stroke;
        c.lineWidth = 2;
        c.stroke();
    } }
    text(s: string, x: number, y: number, size = 14, color = '#eee9d8', align: CanvasTextAlign = 'left', weight = 600) { const c = this.c; c.fillStyle = color; c.font = `${weight} ${size}px "PingFang SC","Microsoft YaHei",sans-serif`; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(s, x, y); }
    line(x: number, y: number, x2: number, y2: number, color: string, width = 2) { const c = this.c; c.beginPath(); c.moveTo(x, y); c.lineTo(x2, y2); c.strokeStyle = color; c.lineWidth = width; c.stroke(); }
    ellipse(x: number, y: number, rx: number, ry: number, color: string, stroke = '', width = 2.8) { const c = this.c; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fillStyle = color; c.fill(); if (stroke) {
        c.strokeStyle = stroke;
        c.lineWidth = width;
        c.stroke();
    } }
    poly(points: number[][], color: string, stroke = '#242823') { const c = this.c; c.beginPath(); points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fillStyle = color; c.fill(); if (stroke) {
        c.strokeStyle = stroke;
        c.lineWidth = 2.8;
        c.lineJoin = 'round';
        c.stroke();
    } }
    spinosaurus(x: number, y: number, scale = 1, flash = false, t = 0, movement = 0, lean = 0, characterId: CharacterId = 'hakimi', shadow = true, gait?: number) {
        const stepPhase = gait === undefined ? t * 10 : gait * Math.PI * 2;
        const c = this.c, ink = '#202720', banana = characterId === 'banana-cat';
        const fur = flash ? '#fff9d5' : banana ? '#e5a052' : '#969b85', shade = flash ? '#eee6c5' : banana ? '#c48443' : '#79836e';
        const cream = flash ? '#fffef0' : '#ede9d9', stripe = flash ? '#c8c5a6' : banana ? '#ad6c33' : '#626e58';
        if (shadow) this.ellipse(x, y + 28 * scale, 36 * scale, 6 * scale, '#293d3038');
        c.save(); c.translate(x, y + 28 * scale); c.scale(scale, scale);
        c.rotate(lean + Math.sin(stepPhase) * .025 * movement);
        c.translate(0, -28);
        c.lineJoin = 'round'; c.lineCap = 'round';
        const finish = (color: string, outlined = true) => {
            c.fillStyle = color; c.fill();
            if (outlined) { c.strokeStyle = ink; c.lineWidth = 2.8; c.stroke(); }
        };
        const sprite = spinosaurusSprite(flash, characterId);
        if (sprite) {
            // The normalized sprite's feet sit at 248/256; anchor them at y=28.
            const bounce = Math.abs(Math.sin(stepPhase)) * 2 * movement;
            c.drawImage(sprite, -48, -65 - bounce, 96, 96);
            c.restore();
            return;
        }
        if (characterId === 'dai-cat') {
            this.daiBody(flash, t, movement, stepPhase, true);
            c.restore(); return;
        }
        // A filled, tapering tail keeps the silhouette smooth even at pickup size.
        c.beginPath(); c.moveTo(-25,-15);
        c.bezierCurveTo(-44,-29,-48,-8,-44,11);
        c.quadraticCurveTo(-42,24,-38,23);
        c.quadraticCurveTo(-36,22,-39,13);
        c.bezierCurveTo(-42,-4,-38,-14,-29,-5); c.closePath(); finish(fur);
        const leg = (hipX: number, footX: number, phase: number, far: boolean) => {
            const footY = 25 + Math.sin(stepPhase + phase) * 2 * movement;
            c.beginPath(); c.moveTo(hipX-5,-3);
            c.quadraticCurveTo(hipX-6,10,footX-5,footY);
            c.quadraticCurveTo(footX,footY+5,footX+5,footY);
            c.lineTo(hipX+5,1); c.closePath(); finish(far ? shade : fur);
            this.ellipse(footX+1,footY+1,7,4,far ? shade : cream,ink);
            if (!far) this.line(footX+2,footY,footX+2,footY+2,stripe,1.2);
        };
        leg(-16,-13,1,true); leg(22,31,4,true);
        // One uninterrupted arch replaces the former seven triangular fur spikes.
        c.beginPath(); c.moveTo(-29,7);
        c.bezierCurveTo(-35,-18,-26,-47,-10,-47);
        c.bezierCurveTo(7,-49,13,-32,20,-19);
        c.quadraticCurveTo(32,-8,26,9);
        c.quadraticCurveTo(15,13,4,3);
        c.quadraticCurveTo(-13,-7,-29,7); c.closePath(); finish(fur);
        c.beginPath(); c.moveTo(-22,-1);
        c.quadraticCurveTo(-8,-13,8,-3);
        c.quadraticCurveTo(19,4,24,-7);
        c.quadraticCurveTo(28,7,23,9);
        c.quadraticCurveTo(9,4,4,3);
        c.quadraticCurveTo(-11,-5,-22,2); c.closePath(); finish(cream,false);
        // Three broad tabby marks, inset from the outer contour.
        for (const [sx,sy] of [[-22,-30],[-12,-39],[-1,-35]]) {
            c.beginPath(); c.moveTo(sx-2,sy); c.quadraticCurveTo(sx+1,sy-2,sx+4,sy+1);
            c.lineTo(sx+5,sy+14); c.quadraticCurveTo(sx+1,sy+12,sx-2,sy); c.closePath(); finish(stripe,false);
        }
        leg(-24,-29,0,false); leg(16,22,3,false);
        if (banana) {
            this.ellipse(30,-4,24,24,flash ? '#fff9d5' : '#f3d44e',ink);
            this.poly([[21,-23],[28,-40],[38,-29],[44,-14]],flash ? '#fff9d5' : '#f3d44e',ink);
            this.line(28,-39,32,-47,'#785435',6);
        }
        // Slightly oversized face, folded-out ears and wide eyes sell the bluff.
        this.poly([[15,-8],[10,-27],[28,-18]],fur,ink);
        this.poly([[31,-18],[44,-26],[46,-6]],fur,ink);
        this.poly([[16,-15],[14,-22],[23,-17]],flash ? cream : '#c2b0a1','');
        this.poly([[36,-17],[41,-21],[42,-12]],flash ? cream : '#c2b0a1','');
        this.ellipse(30,-1,20,18,fur,ink);
        this.ellipse(31,8,16,9,cream);
        for (const [sx,sy] of [[23,-16],[30,-17],[36,-15]])
            this.poly([[sx-2,sy],[sx+2,sy],[sx+1,sy+7]],stripe,'');
        for (const ex of [22,38]) {
            this.ellipse(ex,-3,6.2,7,cream,ink,1.8);
            this.ellipse(ex+.5,-2,2.6,4.8,ink);
            this.ellipse(ex-.3,-4,1,1.3,'#fff');
        }
        this.line(16,-12,22,-13,stripe,2);
        this.line(37,-13,43,-11,stripe,2);
        this.poly([[27,4],[34,4],[30.5,8]],flash ? shade : '#806f64','');
        this.line(30.5,8,30.5,10,ink,1.4);
        this.ellipse(30.5,12,3.8,4,ink);
        this.ellipse(30.5,14,2.3,1.3,flash ? cream : '#c49b8d');
        for (const side of [-1,1]) {
            this.line(30+side*12,6,30+side*23,3,cream,1.3);
            this.line(30+side*13,9,30+side*22,11,cream,1.3);
        }
        c.restore();
    }
    private daiFace(x: number, y: number, scale: number, flash: boolean, blink = false, hiss = false) {
        const c = this.c, ink = '#202720', blue = flash ? '#fff9d5' : '#567bd3', cream = flash ? '#fffef0' : '#fff4d9';
        c.save(); c.translate(x, y); c.scale(scale, scale);
        this.poly([[-23,-9],[-24,-39],[-5,-20],[5,-20],[24,-39],[23,-9]], blue, ink);
        this.ellipse(0, -3, 27, 23, blue, ink);
        this.ellipse(0, 0, 18, 17, cream, ink, 1.5);
        // The face has a softly darker circular patch, but no nose.
        this.ellipse(0, 3, 10, 10, flash ? '#f5edcf' : '#e4d7b4');
        for (const ex of [-7, 7]) {
            if (blink) this.line(ex - 5, -3, ex + 5, -3, ink, 2.5);
            else {
                this.ellipse(ex, -3, 5.8, 6.2, '#fffbea', ink, 1.5);
                this.ellipse(ex + (ex < 0 ? 1 : -1), -4, 3.9, 4.1, '#383827');
            }
        }
        if (hiss) {
            this.line(-16, -13, -5, -10, ink, 2);
            this.line(5, -10, 16, -13, ink, 2);
            this.ellipse(0, 10, 7, 6, ink);
            this.poly([[-5,6],[-1,6],[-3,10]],cream,'');
            this.poly([[1,6],[5,6],[3,10]],cream,'');
        } else {
            c.beginPath(); c.moveTo(-5, 5); c.bezierCurveTo(-7,10,-1,10,0,5);
            c.bezierCurveTo(1,10,7,10,5,5); c.strokeStyle = ink; c.lineWidth = 1.4; c.lineCap = 'round'; c.stroke();
        }
        c.restore();
    }
    private daiBody(flash: boolean, t: number, movement: number, stepPhase: number, arched = false) {
        const c = this.c, ink = '#202720', blue = flash ? '#fff9d5' : '#567bd3', cream = flash ? '#fffef0' : '#fff4d9';
        const step = Math.sin(stepPhase) * 3 * movement;
        if (arched) {
            // Four separate ball limbs, including the far pair; no long legs or claws.
            this.ellipse(-18, 20 - step, 6, 6, cream, ink);
            this.ellipse(22, 20 + step, 6, 6, cream, ink);
            this.ellipse(-24, 9, 13, 13, cream, ink);
            c.beginPath(); c.moveTo(-25, 10);
            c.bezierCurveTo(-39,-14,-29,-43,-12,-43);
            c.bezierCurveTo(6,-45,9,-20,26,-8);
            c.quadraticCurveTo(36,13,15,14);
            c.quadraticCurveTo(-8,2,-25,10); c.closePath();
            c.fillStyle = blue; c.fill(); c.strokeStyle = ink; c.lineWidth = 2.8; c.stroke();
            this.ellipse(-29, 22 + step, 7, 7, cream, ink);
            this.ellipse(12, 22 - step, 7, 7, cream, ink);
            this.daiFace(29, -3, .72, flash, false, true);
        } else {
            this.ellipse(-10, 23 - step, 6, 6, cream, ink);
            this.ellipse(10, 23 + step, 6, 6, cream, ink);
            this.ellipse(0, 17, 17, 10, cream, ink);
            this.ellipse(0, 4, 18, 18, blue, ink);
            this.ellipse(-20, 6 + step * .45, 6, 6, cream, ink);
            this.ellipse(20, 6 - step * .45, 6, 6, cream, ink);
            this.daiFace(0, -16, .85, flash, movement <= .12 && t % 4.2 > 4.02);
        }
    }
    character(type: number, x: number, y: number, scale = 1, flash = false, t = 0, movement = 1, lean = 0, hissing = false, laughLevel = 0, animatedSprite?: HTMLCanvasElement, shadow = true, gait?: number) {
        // The salary cat's four GIF poses are its entire idle and movement animation.
        if (type === 15) { movement = 0; lean = 0; }
        const c = this.c, stepPhase = gait === undefined ? t * 10 : gait * Math.PI * 2;
        if (shadow) this.ellipse(x, y + 27 * scale, 26 * scale, 6 * scale, '#293d3038');
        c.save();
        c.translate(x, y + 27 * scale);
        const breath = (type === 0 || type === 5 || type === 7) ? Math.sin(t * 2.6) * .009 * (1 - movement) : 0;
        c.scale(scale * (1 + (flash ? .045 : 0) - breath * .5), scale * (1 - (flash ? .035 : 0) + breath));
        c.rotate(Math.sin(stepPhase) * .02 * movement + lean);
        c.translate(0, -27 - Math.abs(Math.sin(stepPhase)) * (animatedSprite ? .6 : 1.8) * movement);
        if (type === 9 && hissing) {
            c.translate(0, -laughLevel * 4);
            c.rotate(Math.sin(t * 38) * .065 * laughLevel);
            c.scale(1 + laughLevel * .065, 1 - laughLevel * .065);
        }
        if (type === 13 && hissing) c.scale(1.08, .9);
        if (type === 11 && hissing) {
            c.translate(Math.sin(t * 55) * 1.2, 1);
            c.scale(1.08, .92);
        }
        const outline = '#202720';
        const sprite = animatedSprite ?? characterSprite(type, flash, hissing);
        if (sprite) {
            c.drawImage(sprite, -36, -42.75, 72, 72);
            c.restore();
            return;
        }
        if (type === 7) {
            this.daiBody(flash, t, movement, stepPhase);
            c.restore(); return;
        }
        if (type === 13) {
            const yellow = flash ? '#fff6cd' : '#ffc515', cream = '#ffe895';
            this.ellipse(27, 13, 7, 18, yellow, outline);
            this.ellipse(0, 8, 25, 25, yellow, outline);
            this.ellipse(-3, 10, 17, 20, cream, outline);
            this.ellipse(-20, 26, 12, 8, yellow, outline);
            this.ellipse(16, 27, 12, 9, yellow, outline);
            this.ellipse(-14, -37, 6, 18, yellow, outline);
            c.save(); c.translate(13, -37); c.rotate(.55); this.ellipse(0, 0, 7, 19, yellow, outline); c.restore();
            this.ellipse(-3, -19, 21, 22, yellow, outline);
            this.ellipse(-13, -10, 18, 12, yellow, outline);
            this.ellipse(-18, -15, 10, 7, '#754020', outline);
            this.ellipse(-10, -29, 5, 6, '#fff9dc'); this.ellipse(7, -26, 5, 6, '#fff9dc');
            this.ellipse(-9, -28, 2.8, 3.5, '#4b301b'); this.ellipse(8, -25, 2.8, 3.5, '#4b301b');
            this.ellipse(-22, 3, 6, 9, yellow, outline); this.ellipse(16, 5, 7, 9, yellow, outline);
            c.restore(); return;
        }
        if (type === 11) {
            const orange = flash ? '#fff6cd' : '#d88c42', cream = '#f6dfac';
            this.ellipse(-11, 25, 9, 8, orange, outline);
            this.ellipse(11, 25, 9, 8, orange, outline);
            this.ellipse(0, 5, 26, 25, orange, outline);
            this.ellipse(-25, -20, 12, 7, orange, outline);
            this.ellipse(25, -20, 12, 7, orange, outline);
            this.poly([[-21, -22], [-19, -43], [-8, -27]], cream, outline);
            this.poly([[21, -22], [19, -43], [8, -27]], cream, outline);
            this.ellipse(0, -15, 25, 22, orange, outline);
            this.ellipse(-10, -20, 6, 6, cream);
            this.ellipse(10, -20, 6, 6, cream);
            this.ellipse(-9, -19, 3, 4, outline);
            this.ellipse(9, -19, 3, 4, outline);
            this.line(-17, -30, -5, hissing ? -24 : -27, outline, 4);
            this.line(5, hissing ? -24 : -27, 17, -30, outline, 4);
            this.ellipse(0, -3, 20, 13, cream, outline);
            this.ellipse(-10, -7, 3, 2, '#97663f');
            this.ellipse(10, -7, 3, 2, '#97663f');
            this.line(-12, 3, 12, 3, '#97663f', 3);
        }
        else if (type === 9) {
            const yellow = flash ? '#fff6cd' : '#e8b92f';
            this.ellipse(-12, 25, 10, 7, '#72663b', outline);
            this.ellipse(12, 25, 10, 7, '#72663b', outline);
            this.ellipse(0, 2, 27, 29, yellow, outline);
            this.ellipse(0, -22, 19, 18, yellow, outline);
            this.ellipse(0, 10, 20, 18, '#f0dba0');
            if (hissing) {
                this.line(-13, -25, -5, -28, outline, 3);
                this.line(5, -28, 13, -25, outline, 3);
                this.ellipse(0, -13, 12, 10, '#302528', outline);
                this.ellipse(0, -8, 7, 4, '#d78179');
                this.line(-7, -19, 7, -19, '#fff0cc', 3);
            } else {
                this.ellipse(-9, -24, 6, 7, '#92ac6a', outline);
                this.ellipse(9, -24, 6, 7, '#92ac6a', outline);
                this.ellipse(-9, -24, 3, 4, outline);
                this.ellipse(9, -24, 3, 4, outline);
                this.line(-5, -13, 5, -13, outline, 2);
            }
            this.ellipse(-19, 7, 9, 13, yellow, outline);
            this.ellipse(19, 7, 9, 13, yellow, outline);
            this.ellipse(-9, hissing ? 15 : 11, 9, 5, '#72663b', outline);
            this.ellipse(9, hissing ? 15 : 11, 9, 5, '#72663b', outline);
        }
        else if (type === 2) {
            this.ellipse(-14, 21, 8, 12, '#bb8550', outline);
            this.ellipse(14, 21, 8, 12, '#bb8550', outline);
            this.ellipse(-24, -8, 9, 20, '#a87143', outline);
            this.ellipse(24, -8, 9, 20, '#a87143', outline);
            this.ellipse(0, -1, 26, 29, flash ? '#fff6cd' : '#c8955f', outline);
            this.line(-19, -16, -7, -13, outline, 4);
            this.line(7, -13, 19, -16, outline, 4);
            this.ellipse(-12, -10, 4, 3, outline);
            this.ellipse(12, -10, 4, 3, outline);
            this.ellipse(0, 12, 17, 21, '#301e25', outline);
            this.ellipse(0, 23, 10, 7, '#d16f76');
            for (let i = 0; i < 4; i++)
                this.poly([[-13 + i * 7, 0], [-8 + i * 7, 0], [-10 + i * 7, 8]], '#f5ead0', '');
            this.ellipse(0, -4, 10, 7, outline);
        }
        else {
            const orange = type === 1, banana = type === 5, col = flash ? '#fff9d5' : orange || banana ? '#cf9555' : '#969b85';
            if (banana) { this.ellipse(0,-3,35,35,flash ? '#fff9d5' : '#f3d44e',outline); this.poly([[-24,-23],[0,-50],[23,-25]],flash ? '#fff9d5' : '#f3d44e',outline); this.line(0,-49,5,-59,'#785435',6); }
            this.ellipse(-12, 24, 8, 9, orange ? '#ce975d' : '#e2dfcc', outline);
            this.ellipse(12, 24, 8, 9, orange ? '#ce975d' : '#e2dfcc', outline);
            this.poly(orange ? [[-27, -5], [-35, -17], [-8, -20]] : [[-27, -8], [-30, -32], [-8, -21]], col);
            this.poly(orange ? [[27, -5], [35, -17], [8, -20]] : [[27, -8], [30, -32], [8, -21]], col);
            this.ellipse(0, 0, 31, 29, col, outline);
            this.ellipse(0, 12, 26, 17, orange ? '#e2b981' : '#ede9d9');
            {
                for (let k = -1; k <= 1; k++)
                    this.line(k * 10, -25, k * 8, -13, orange || banana ? '#9c693f' : '#666e59', 4);
                this.line(-28, -4, -20, 0, orange || banana ? '#ac783e' : '#606c58', 3);
                this.line(28, -4, 20, 0, orange || banana ? '#ac783e' : '#606c58', 3);
            }
            if (orange) {
                this.ellipse(-13, -4, 9, 10, '#eee0b7', outline);
                this.ellipse(13, -4, 9, 10, '#eee0b7', outline);
                this.ellipse(-11, -3, 6, 8, outline);
                this.ellipse(11, -3, 6, 8, outline);
                this.line(-25, -16, -5, -11, outline, 3);
                this.line(5, -11, 25, -16, outline, 3);
            }
            else {
                this.ellipse(-13, -4, 10, 11, outline);
                this.ellipse(13, -4, 10, 11, outline);
                this.ellipse(-16, -8, 2.6, 2.6, '#fff');
                this.ellipse(10, -8, 2.6, 2.6, '#fff');
            }
            this.poly([[-4, 7], [4, 7], [0, 11]], orange ? '#865345' : '#686b62', '');
            this.line(0, 11, -5, 15, outline, 1.5);
            this.line(0, 11, 5, 15, outline, 1.5);
            if (orange) {
                for (const side of [-1, 1]) {
                    this.line(side * 15, 11, side * 36, 7, '#ece0bc', 1);
                    this.line(side * 16, 15, side * 36, 18, '#ece0bc', 1);
                }
            }
        }
        c.restore();
    }
    button(x: number, y: number, w: number, h: number, label: string, action: string, primary = false) { const hovered = this.hover === action; const c = this.c; c.save(); if (this.pressed === action) { c.translate(x + w / 2, y + h / 2); c.scale(.96, .96); c.translate(-x - w / 2, -y - h / 2); } this.box(x, y, w, h, primary ? (hovered ? '#d5ef94' : '#c1de7a') : (hovered ? '#424b3d' : '#2b332c'), 8, primary ? '' : '#515c49'); this.text(label, x + w / 2, y + h / 2, 14, primary ? '#20271b' : '#dedfcd', 'center', 700); c.restore(); this.buttons.push({ x: x * this.uiScale + this.uiOffset.x, y: y * this.uiScale + this.uiOffset.y, w: w * this.uiScale, h: h * this.uiScale, action }); }
    icon(id: number, x: number, y: number, size = 29, evolved = false) {
        drawAbilityIcon(this.c, id, x, y, size, evolved);
    }
    catEar(x: number, y: number, radius: number, angle: number) {
        const c = this.c; c.save(); c.translate(x,y); c.rotate(angle); c.scale(radius / 20, radius / 20);
        c.lineJoin = 'round'; c.lineWidth = 3;
        c.beginPath(); c.moveTo(-17,15);
        c.bezierCurveTo(-20,7,-18,-14,-15,-21);
        c.bezierCurveTo(-13,-27,1,-17,8,-8);
        c.quadraticCurveTo(13,1,18,10);
        c.quadraticCurveTo(0,7,-17,15);
        c.fillStyle = '#a9a58c'; c.fill(); c.strokeStyle = '#30332a'; c.stroke();
        c.beginPath(); c.moveTo(-13,8);
        c.quadraticCurveTo(-15,-7,-13,-18);
        c.quadraticCurveTo(-5,-16,4,-5);
        c.quadraticCurveTo(-6,-1,-13,8);
        c.fillStyle = '#e8c1b4'; c.fill();
        c.restore();
    }
    chickenFace(x: number, y: number, scale: number) {
        const c = this.c; c.save(); c.translate(x,y); c.scale(scale,scale);
        this.ellipse(0, 12, 56, 73, '#f7f3e7', '#cac7b9');
        this.ellipse(-17, 2, 7, 10, '#251e1b'); this.ellipse(18, 2, 7, 10, '#251e1b');
        this.ellipse(-19,-1,2,3,'#fff'); this.ellipse(16,-1,2,3,'#fff');
        this.ellipse(0, -55, 18, 28, '#cf2718', '#922114');
        this.ellipse(-3,-67,15,20,'#e6381d');
        this.ellipse(-6,-72,5,7,'#f26c36');
        this.ellipse(0, 33, 23, 27, '#efad09', '#b6740b');
        this.ellipse(-6,25,8,12,'#ffd046');
        c.restore();
    }
    chickenOverlay(g: Game) {
        if (!g.chicken) return;
        const c = this.c, age = g.chicken.age, evolved = g.chicken.evolved;
        const growth = Math.min(1, age / CHICKEN_IMPACT);
        const fade = age <= CHICKEN_IMPACT ? 1 : Math.max(0, (CHICKEN_DURATION - age) / (CHICKEN_DURATION - CHICKEN_IMPACT));
        c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip(); c.globalAlpha = fade;
        const scale = .15 + 4.7 * growth * growth;
        if (evolved && growth > .55) {
            // Local burst around the face, with open space between ink rays.
            c.save(); c.translate(W / 2, H / 2); c.globalAlpha *= .6;
            for (let i = 0; i < 12; i++) {
                const a = i * Math.PI / 6, r = scale * 65;
                this.poly([[Math.cos(a-.035)*r,Math.sin(a-.035)*r],
                    [Math.cos(a)*(r+28),Math.sin(a)*(r+28)],
                    [Math.cos(a+.035)*r,Math.sin(a+.035)*r]], '#efdfac', '#746348');
            }
            c.restore();
        }
        c.translate(W / 2, H / 2);
        const squash = Math.sin(growth * Math.PI) * (evolved ? .23 : .12);
        c.scale(1 + squash, 1 - squash);
        this.chickenFace(0, 0, scale); c.restore();
    }
    whitePaw(x: number, y: number, scale: number) {
        const c = this.c; c.save(); c.translate(x, y); c.scale(scale, scale);
        this.box(-15, -61, 30, 57, '#797b66', 10, '#394033');
        for (let i = 0; i < 3; i++) this.line(-13, -51 + i * 11, 10, -46 + i * 11, '#424b3c', 5);
        this.ellipse(1, 6, 24, 16, '#fffdf4', '#575e4d');
        for (let i = 0; i < 3; i++) this.line(-12 + i * 11, 7, -13 + i * 11, 16, '#cecfc2', 1.5);
        c.restore();
    }
    newAttacks(g: Game, ox: number, oy: number) {
        const c = this.c;
        c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip();
        for (const ear of g.ears) {
            const x = ear.x + ox, y = ear.y + oy;
            if (x < -70 || x > W + 70 || y < -70 || y > H + 70) continue;
            const angle = Math.atan2(ear.vy, ear.vx), age = g.time - ear.born;
            motionTail(c, x, y, angle, ear.radius, '#c8b9a2', ear.evolved);
            if (ear.evolved && age > .02) {
                c.save(); c.globalAlpha = .16;
                this.catEar(x - Math.cos(angle) * ear.radius * .65, y - Math.sin(angle) * ear.radius * .65, ear.radius * .92, ear.angle - .6); c.restore();
            }
            c.save(); c.translate(x, y); c.rotate(ear.angle);
            c.scale(.78 + .22 * Math.abs(Math.cos(age * 8)), 1);
            this.catEar(0, 0, ear.radius, 0); c.restore();
        }
        for (let i = 0; i < g.gums.length; i++) {
            const gum = g.gums[i], evolved = g.evolved[ID.gum];
            const a = g.gumAngle + i * Math.PI * 2 / g.gums.length, tangent = a + Math.PI / 2;
            const stretch = 1 + Math.sin(g.time * 12 + i * 2) * (evolved ? .18 : .06);
            motionTail(c, gum.x + ox, gum.y + oy, tangent, 11 * g.attackRange, '#e6a7c7', evolved);
            c.save(); c.translate(gum.x + ox, gum.y + oy); c.rotate(tangent); c.scale(g.attackRange * stretch, g.attackRange / stretch);
            this.ellipse(0, 4, 13, 7, '#75426120');
            if (evolved) {
                c.beginPath(); c.moveTo(-9,-6); c.quadraticCurveTo(-19,-2,-21,0); c.quadraticCurveTo(-14,4,-9,5);
                c.fillStyle = '#edbbd48c'; c.fill();
            }
            this.box(-12, -9, 24, 18, evolved ? '#f3bfdc' : '#efa9ca', evolved ? 9 : 6, '#755468');
            this.line(-6, -4, 3, -4, '#fff0e4', 2); c.restore();
        }
        for (const p of g.paws) {
            const x = p.x + ox, y = p.y + oy, landing = p.age >= .18;
            const fall = easeOut(p.age / .18), recovery = Math.max(0, (p.age - .18) / .37);
            c.save(); c.globalAlpha = Math.min(1, (.55 - p.age) / .1);
            this.ellipse(x, y, p.radius, p.radius * .6, '#eee4c315', '#d7cead55', 1);
            c.translate(x, y); c.rotate(p.angle);
            // Approach and rebound are cosmetic; contact is still exactly at .18 seconds.
            const compression = landing ? Math.sin(Math.min(1, recovery / .3) * Math.PI) * (p.evolved ? .36 : .24) : 0;
            const lift = landing ? easeOut(Math.max(0, (recovery - .3) / .7)) * 40 : (1 - fall) * 130;
            c.translate(0, -lift); c.scale(1 + compression, 1 - compression);
            this.whitePaw(0, 0, p.radius / 30);
            if (!landing) {
                c.globalAlpha *= .4;
                for (const side of [-1, 1]) this.line(side * p.radius * .75, -55, side * p.radius * .75, -83, '#eee6cd', 2);
            }
            c.restore();
        }
        c.restore();
    }
    clawSwipe(g: Game) {
        const c = this.c;
        const progress = Math.max(0, Math.min(1, 1 - g.slash / SLASH_DURATION));
        // A fast outward swipe followed by a softer return, driven by game time.
        const swing = progress < .45
            ? 1 - Math.pow(1 - progress / .45, 3)
            : Math.pow((1 - progress) / .55, .7);
        const fade = Math.min(1, (1 - progress) / .25);
        const evolved = g.evolved[2];
        c.save();
        c.translate(ANCHOR.x, ANCHOR.y);
        c.scale(g.slashDirection * g.attackRange, g.attackRange);
        c.globalAlpha = fade * .8;
        c.lineCap = 'round';
        const reveal = easeOut(progress / .25);
        for (let i = 0; i < 3; i++) {
            c.save(); c.globalAlpha *= Math.max(0, 1 - Math.max(0, progress - .55 - i * .07) * 3);
            c.beginPath();
            const y = -28 + i * 23, tip = 28 + reveal * (100 - i * 6);
            c.moveTo(15, y - 5); c.quadraticCurveTo(65, y - 18, tip, y + 8);
            c.quadraticCurveTo(70, y - (evolved ? 4 : 9), 15, y - 5);
            c.closePath(); c.fillStyle = evolved ? '#f4c48c' : '#f0e8d5'; c.fill();
            c.strokeStyle = '#685847'; c.lineWidth = 1.5; c.stroke();
            if (evolved) {
                this.poly([[tip - 12,y+3],[tip - 1,y-8],[tip - 5,y+7]], '#f0dcad', '#685847');
                this.line(32, y + 8, 55, y + 9, '#e6b78677', 2);
            }
            c.restore();
        }
        c.globalAlpha = fade;
        c.translate(25 + swing * 65, -24 + progress * 48);
        c.rotate(-.9 + swing * 1.25 + progress * .5);
        c.scale(evolved ? 1.2 : 1, evolved ? 1.2 : 1);
        const outline = '#30382d', fur = evolved ? '#e7b078' : '#ede9d9';
        this.box(-12, 5, 24, 29, '#969b85', 10, outline);
        this.ellipse(0, 0, 22, 23, fur, outline);
        for (let i = 0; i < 4; i++) {
            const x = -18 + i * 12, y = Math.abs(i - 1.5) * 5 - 20;
            this.poly([[x - 4, y - 4], [x + 1, y - 17], [x + 5, y - 3]], '#fffbed', outline);
            this.ellipse(x, y, 8, 10, fur, outline);
            this.ellipse(x, y + 1, 4, 5, '#dc928c');
        }
        this.ellipse(0, 6, 12, 10, '#dc928c');
        this.ellipse(-6, 2, 7, 7, '#dc928c');
        this.ellipse(6, 2, 7, 7, '#dc928c');
        c.restore();
    }
    private eliteCharges(g: Game, ox: number, oy: number) {
        const c = this.c;
        for (const e of g.enemies) {
            const charge = e.charge;
            if (!e.alive || !charge || charge.phase === 'chase' || charge.phase === 'recovery') continue;
            c.save(); c.translate(charge.x + ox, charge.y + oy); c.rotate(charge.angle);
            const progress = charge.phase === 'charge' ? 1 : Math.max(0, Math.min(1, 1 - charge.remaining / (NIULAI.tracking + NIULAI.lock)));
            const locked = charge.phase === 'charge' || charge.remaining <= NIULAI.lock;
            c.fillStyle = '#ed29332e'; c.fillRect(0, -NIULAI.width / 2, NIULAI.length, NIULAI.width);
            c.fillStyle = locked ? '#f52f4266' : '#f52f4248';
            c.fillRect(0, -NIULAI.width / 2, NIULAI.length * progress, NIULAI.width);
            c.strokeStyle = '#70232be6'; c.lineWidth = 6;
            c.strokeRect(0, -NIULAI.width / 2, NIULAI.length, NIULAI.width);
            c.strokeStyle = `rgba(255, 76, 83, ${.78 + .22 * Math.sin(g.time * 24)})`; c.lineWidth = 3;
            c.strokeRect(0, -NIULAI.width / 2, NIULAI.length, NIULAI.width);
            // Arrowheads make the locked direction readable without adding a DOM label.
            for (let x = 90; x < NIULAI.length; x += 120) {
                this.line(x - 12, -12, x, 0, locked ? '#ffe4c7' : '#ff8b85', 3);
                this.line(x, 0, x - 12, 12, locked ? '#ffe4c7' : '#ff8b85', 3);
            }
            if (charge.phase === 'charge') {
                for (let i = 0; i < 7; i++) {
                    const age = (g.time * 3 + i / 7) % 1;
                    const x = charge.distance - 10 - age * 90;
                    if (x < 0) continue;
                    this.ellipse(x, Math.sin(i * 13) * (12 + age * 22), 4 + age * 10, 3 + age * 6, `rgba(174, 140, 91, ${(1 - age) * .4})`);
                }
            }
            c.restore();
        }
    }
    private eliteJumps(g: Game, ox: number, oy: number) {
        const c = this.c, radius = KANGAROO.radius;
        for (const e of g.enemies) {
            const jump = e.jump;
            if (!e.alive || !jump || jump.phase === 'chase' || jump.phase === 'windup') continue;
            const x = jump.x + ox, y = jump.y + oy;
            if (x + radius < 0 || x - radius > W || y + radius < 0 || y - radius > H) continue;
            c.save(); c.translate(x, y);
            if (jump.phase === 'recovery') {
                const progress = 1 - jump.remaining / KANGAROO.recovery;
                c.globalAlpha = Math.max(0, 1 - progress * 1.6);
                this.ellipse(0, 0, radius * (.45 + progress), radius * (.45 + progress), 'transparent', '#ffe1a0', 5);
                this.ellipse(0, 0, radius * (.3 + progress * .7), radius * (.3 + progress * .7), '#e5bd6330', '#bd884c', 2);
            } else {
                const total = KANGAROO.tracking + KANGAROO.lock + KANGAROO.falling;
                const left = jump.remaining + (jump.phase === 'tracking' ? KANGAROO.lock + KANGAROO.falling : jump.phase === 'locked' ? KANGAROO.falling : 0);
                const progress = Math.max(0, Math.min(1, 1 - left / total));
                this.ellipse(0, 0, radius, radius, '#ed29332e');
                this.ellipse(0, 0, radius * Math.sqrt(progress), radius * Math.sqrt(progress), '#f52f4248');
                this.ellipse(0, 0, radius, radius, 'transparent', '#70232be6', 6);
                const pulse = .78 + .22 * Math.sin(progress * Math.PI * 12);
                this.ellipse(0, 0, radius, radius, 'transparent', `rgba(255,76,83,${pulse})`, 3);
                if (jump.phase === 'locked' && jump.remaining > KANGAROO.lock - .16) {
                    c.globalAlpha = (jump.remaining - KANGAROO.lock + .16) / .16;
                    this.ellipse(0, 0, radius, radius, '#fff1ce44', '#fff1ce', 4);
                }
            }
            c.restore();
        }
    }
    private fallingKangaroos(g: Game, ox: number, oy: number) {
        for (const e of g.enemies) {
            if (!e.alive || e.jump?.phase !== 'falling') continue;
            const jump = e.jump, progress = 1 - jump.remaining / KANGAROO.falling;
            const x = jump.x + ox, landingY = jump.y + oy;
            // Start above the current viewport, independently of the takeoff position.
            const height = Math.max(H + 100, landingY + 100);
            const y = landingY - height * (1 - progress * progress);
            this.c.save(); this.c.translate(x, y); this.c.scale(.94, 1.1);
            this.character(13, 0, -27 * 1.05 * ENEMY_VISUAL_SCALE, 1.05 * ENEMY_VISUAL_SCALE, e.flash > 0, g.time, 0, 0, false, 0, undefined, false);
            this.c.restore();
        }
    }
    private eliteHissPath(hiss: EliteHiss, radius: number) {
        const c = this.c, halfAngle = ELITE_HISS[hiss.kind].halfAngle;
        c.beginPath();
        if (hiss.kind === 'cone') c.moveTo(0, 0);
        c.arc(0, 0, radius, hiss.angle - halfAngle, hiss.angle + halfAngle);
        c.closePath();
    }
    private eliteHisses(g: Game, ox: number, oy: number, released: boolean) {
        const c = this.c;
        for (const e of g.enemies) {
            const hiss = e.hiss;
            if (!e.alive || !hiss || hiss.phase !== (released ? 'recovery' : 'windup')) continue;
            const shape = ELITE_HISS[hiss.kind], x = hiss.x + ox, y = hiss.y + oy;
            // A source outside the screen may still threaten the visible playfield.
            if (x + shape.radius < 0 || x - shape.radius > W || y + shape.radius < 0 || y - shape.radius > H) continue;
            c.save(); c.translate(x, y);
            if (!released) {
                const progress = Math.max(0, Math.min(1, 1 - hiss.remaining / shape.windup));
                this.eliteHissPath(hiss, shape.radius);
                c.fillStyle = '#ed29332e'; c.fill();
                this.eliteHissPath(hiss, shape.radius * Math.sqrt(progress));
                c.fillStyle = '#f52f4248'; c.fill();
                this.eliteHissPath(hiss, shape.radius);
                c.strokeStyle = '#70232be6'; c.lineWidth = 6; c.stroke();
                const pulse = .78 + .22 * Math.sin(progress * Math.PI * 12);
                c.strokeStyle = `rgba(255, 76, 83, ${pulse})`; c.lineWidth = 3; c.stroke();
            } else if (e.eliteKind === 'naiwa') {
                const level = this.laughLevel(e.uid);
                const elapsed = NAIWA.recovery - hiss.remaining;
                this.eliteHissPath(hiss, shape.radius);
                c.fillStyle = `rgba(255, 102, 70, ${.3 * Math.max(0, 1 - elapsed / .16)})`; c.fill();
                // Propagate the audio envelope outward: every crest carries an earlier laugh syllable.
                for (let radius = shape.radius; radius >= 24; radius -= 7) {
                    const energy = this.laughLevel(e.uid, (radius - 24) / 420);
                    if (energy < .035) continue;
                    const fade = 1 - radius / (shape.radius + 12);
                    c.beginPath(); c.arc(0, 0, radius, 0, Math.PI * 2);
                    c.strokeStyle = `rgba(255, ${Math.round(140 + energy * 95)}, 180, ${energy * fade * .85})`;
                    c.lineWidth = 1 + energy * 4; c.stroke();
                }
                c.beginPath(); c.arc(0, 0, 24 + level * 9, 0, Math.PI * 2);
                c.strokeStyle = `rgba(255, 240, 210, ${level * .9})`;
                c.lineWidth = 2 + level * 3; c.stroke();
            } else {
                const progress = Math.max(0, Math.min(1, 1 - hiss.remaining / ELITE_HISS.recovery));
                // The whole warned area flashes at impact; expanding rings are visual only.
                this.eliteHissPath(hiss, shape.radius);
                c.fillStyle = `rgba(255, 102, 70, ${.35 * Math.max(0, 1 - progress * 5)})`; c.fill();
                c.strokeStyle = `rgba(255, 197, 163, ${.8 * (1 - progress)})`; c.lineWidth = 3; c.stroke();
                for (let i = 0; i < 3; i++) {
                    const travel = Math.min(1, progress * 1.5 - i * .14);
                    if (travel <= 0) continue;
                    c.beginPath();
                    c.arc(0, 0, shape.radius * travel, hiss.angle - shape.halfAngle, hiss.angle + shape.halfAngle);
                    c.strokeStyle = i === 0 ? '#fff1d9' : '#ff826f';
                    c.globalAlpha = (1 - progress) * (1 - i * .18);
                    c.lineWidth = 5 - i; c.stroke();
                }
            }
            c.restore();
        }
    }
    private playerVisual(g: Game) {
        const c = this.c, a = g.playerAnimation, mix = a.formMix;
        this.ellipse(ANCHOR.x, ANCHOR.y, 22 + mix * 9, 5.5, '#293d3038');
        const flash = g.invulnerable > 0;
        const sprite = playerAnimationSprite(g.characterId, g.time, a.phase, a.motion, flash);
        if (mix < .995) {
            c.save(); c.globalAlpha = 1 - mix;
            this.character(characterConfig(g.characterId).sprite, ANCHOR.x, ANCHOR.y - 27 * .85,
                .85, flash, g.time, a.motion, a.lean, false, 0, sprite, false, a.phase);
            c.restore();
        }
        if (mix > .005) {
            c.save(); c.globalAlpha = mix;
            this.spinosaurus(ANCHOR.x, ANCHOR.y - 28 * .85, .85, flash, g.time, a.motion, a.lean, g.characterId, false, a.phase);
            c.restore();
        }
    }
    draw(g: Game, dt = 1 / 60) {
        const c = this.c;
        this.clock += dt;
        if (this.lastMode !== g.mode) { this.lastMode = g.mode; this.modeAge = 0; if (g.mode === 'evolution') this.shake = .24; }
        this.modeAge += dt;
        const playing = g.mode === 'playing', blend = 1 - Math.exp(-dt * 16);
        this.hp += (Math.max(0, g.player.hp / g.maxHP) - this.hp) * blend;
        this.xp += (Math.min(1, g.xp / g.need) - this.xp) * blend;
        if (playing) {
            this.noticeLife = Math.max(0, this.noticeLife - dt);
            for (const p of this.particles) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; }
            this.particles = this.particles.filter(p => p.life > 0);
        }
        this.chestLife = Math.max(0, this.chestLife - dt);
        this.shake = Math.max(0, this.shake - dt);

        this.buttons = [];
        c.clearRect(0, 0, W, H);
        c.fillStyle = '#81976c';
        c.fillRect(0, 0, W, H);
        c.save();
        c.translate(Math.sin(this.clock * 75) * this.shake * 9, Math.cos(this.clock * 63) * this.shake * 6);
        const ox = ANCHOR.x - g.player.x, oy = ANCHOR.y - g.player.y;
        this.forestRenderer.drawGround(c, g.forest, ox, oy, W, H);
        const obstacles = g.forest.visible(-ox - 100, -oy - 40, W - ox + 100, H - oy + 160)
            .flatMap(chunk => chunk.obstacles)
            .filter(o => o.x + ox > -90 && o.x + ox < W + 90 && o.y + oy > -30 && o.y + oy < H + 160);
        for (const o of obstacles) this.forestRenderer.shadow(c, o, ox, oy);
        const step = Math.floor(g.playerAnimation.phase * 2);
        if (playing && step !== this.dustStep && g.playerAnimation.motion > .2) {
            this.footDust.push({ x: g.player.x, y: g.player.y, born: g.time, side: step % 2 ? 1 : -1 });
            if (this.footDust.length > 12) this.footDust.shift();
        }
        this.dustStep = step;
        this.footDust = this.footDust.filter(p => g.time - p.born < .35);
        for (const p of this.footDust) {
            const age = (g.time - p.born) / .35;
            c.save(); c.globalAlpha = (1 - age) * .3;
            this.ellipse(p.x + ox + p.side * (8 + age * 5), p.y + oy + 2, 2 + age * 5, 1 + age * 2, '#d6c9a1'); c.restore();
        }
        const sx = (x: number) => x + ox, sy = (y: number) => y + oy;
        for (const d of g.drops) {
            const x = sx(d.x), y = sy(d.y) + (d.chest || d.kind ? Math.sin(g.time * 3 + d.x) * 2 : 0);
            if (x < -20 || x > W + 20 || y < -20 || y > H + 20)
                continue;
            if (d.kind) {
                this.ellipse(x, y + 13, 16, 5, '#254b352d');
                if (d.kind === 'heal') {
                    c.save(); c.translate(x, y); c.rotate(.3);
                    this.box(-8, -19, 16, 34, '#efb29c', 3, '#814e3a');
                    this.box(-8, -19, 16, 5, '#fff0d4', 1);
                    this.text('猫', 0, -5, 10, '#653d2d', 'center');
                    this.text('条', 0, 7, 10, '#653d2d', 'center'); c.restore();
                } else if (d.kind === 'magnet') {
                    this.ellipse(x, y, 19, 19, '#e2ffff66', '#bff6eb');
                    this.box(x - 12, y - 12, 24, 24, '#ff6900', 8);
                    // Xiaomi's geometric mi mark.
                    this.line(x - 7, y + 5, x - 7, y - 5, '#fff', 2.5);
                    this.line(x - 7, y - 5, x + 1, y - 5, '#fff', 2.5);
                    this.line(x + 1, y - 5, x + 1, y + 5, '#fff', 2.5);
                    this.line(x - 3, y - 1, x - 3, y + 5, '#fff', 2.5);
                    this.line(x + 6, y - 5, x + 6, y + 5, '#fff', 2.5);
                } else if (d.kind === 'spinosaurus') {
                    this.ellipse(x, y, 22, 22, '#d9eec688', '#efffc9');
                    this.spinosaurus(x - 3, y + 5, .43, false, 0, 0, 0, g.characterId);
                } else if (d.kind === 'bomb') {
                    this.line(x + 3, y - 12, x + 10, y - 21, '#5a3a22', 3);
                    this.ellipse(x + 11, y - 22, 4, 4, '#ffdc70');
                    this.ellipse(x, y, 14, 14, '#30363c', '#141e26');
                    this.ellipse(x - 5, y - 5, 4, 3, '#89929a');
                }
            } else if (d.chest) {
                this.box(x - 13, y - 10, 26, 22, '#d7a442', 4, '#54412c');
                this.line(x - 13, y - 2, x + 13, y - 2, '#54412c');
                this.box(x - 3, y - 5, 6, 9, '#fff0a7', 1);
            }
            else {
                this.experienceOrb(x, y, d.value);
            }
        }
        this.honeyGround(g, ox, oy);
        if (g.levels[ID.aura]) this.auraVisual(ANCHOR.x, ANCHOR.y, g.auraRange, g.evolved[ID.aura], false, g.time);
        const scene: { depth: number; draw: () => void }[] = [];
        for (const o of obstacles) scene.push({ depth: o.y, draw: () => this.forestRenderer.obstacle(c, o, ox, oy, g.player) });
        for (const t of g.trucks) {
            const margin = 180 * g.attackRange;
            if (t.x + ox < -margin || t.x + ox > W + margin || t.y + oy < -margin || t.y + oy > H + margin) continue;
            scene.push({ depth: t.y + (t.dy ? 75 : 32.5) * g.attackRange,
                draw: () => drawTruck(c, t.x + ox, t.y + oy, t.dx, t.dy, g.attackRange, g.time, t.evolved, g.time - t.born) });
        }
        for (const e of g.enemies) {
            if (!e.alive || enemyIsAirborne(e)) continue;
            const x = sx(e.x), y = sy(e.y);
            if (x < -60 || x > W + 60 || y < -20 || y > H + 110) continue;
            scene.push({ depth: e.y, draw: () => {
                const visualScale = (e.elite ? 1.05 : .62) * ENEMY_VISUAL_SCALE;
                const braced = !enemyCanMove(e);
                const charging = e.charge?.phase === 'charge';
                const shake = e.charge?.phase === 'windup' ? Math.sin(g.time * 45) * 1.2 : 0;
                this.character(e.eliteKind === 'kangaroo' ? 13 : e.eliteKind === 'niulai' ? 11 : e.eliteKind === 'naiwa' ? 9 : e.elite ? 1 : 2, x + shake, y - 27 * visualScale, visualScale, e.flash > 0,
                    g.time + e.x * .007 + e.y * .009, braced ? 0 : 1, 0, charging || e.hiss?.phase === 'recovery' || e.jump?.phase === 'windup' || e.jump?.phase === 'recovery', e.eliteKind === 'naiwa' ? this.laughLevel(e.uid) : 0);
                if (!g.spinosaurusActive && (e.slowUntil ?? 0) > g.time) {
                    c.save(); c.globalAlpha = Math.min(.65, (e.slowUntil! - g.time) * 2);
                    const pulse = Math.sin(g.time * 8 + e.uid) * 2;
                    this.line(x - 10, y + 3, x + 9, y + 3, '#af96c4', 2);
                    this.text('♪', x + 12, y - 3 + pulse, 12, '#ae90c2', 'center'); c.restore();
                }
                if (g.spinosaurusActive) {
                    const top = y - (e.elite ? 76 : 49) * ENEMY_VISUAL_SCALE;
                    this.box(x - 5, top - 8, 10, 17, '#303b2de6', 4);
                    this.text('!', x, top, 15, '#f2e6a2', 'center', 800);
                }
            } });
        }
        scene.push({ depth: g.player.y, draw: () => this.playerVisual(g) });
        scene.sort((a, b) => a.depth - b.depth);
        for (const object of scene) object.draw();
        if (g.intimidationWave) {
            const age = g.time - g.intimidationWave.startedAt;
            if (age >= 0 && age < .8) {
                c.save(); c.globalAlpha = (1 - age / .8) * .8;
                const radius = 25 + age * 850;
                this.ellipse(sx(g.intimidationWave.x), sy(g.intimidationWave.y), radius, radius, 'transparent', '#f0ffd0');
                c.restore();
            }
        }
        for (const wave of g.waves) {
            c.save();
            c.globalAlpha = Math.min(1, (1 - wave.radius / wave.maxRadius) * 2);
            this.sonicBands(sx(wave.x), sy(wave.y), wave.radius, wave.angle, wave.halfAngle, wave.evolved);
            c.restore();
        }
        this.newAttacks(g, ox, oy);
        this.foodProjectiles(g, ox, oy);
        this.dartProjectiles(g, ox, oy);
        this.tornadoProjectiles(g, ox, oy);
        if (g.slash) {
            this.clawSwipe(g);
        }
        for (const n of g.numbers) {
            c.save(); c.globalAlpha = Math.min(1, n.life * 4);
            c.font = '800 17px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
            c.strokeStyle = '#334124'; c.lineWidth = 3;
            c.strokeText(String(n.value), sx(n.x), sy(n.y) - 16);
            c.fillStyle = n.value >= 100 ? '#ff6868' : n.value >= 50 ? '#ffb347' : '#fff5cb';
            c.fillText(String(n.value), sx(n.x), sy(n.y) - 16); c.restore();
        }
        for (const p of this.particles) {
            c.save(); c.globalAlpha = p.life / p.max;
            this.ellipse(sx(p.x), sy(p.y), p.size, p.size, p.color); c.restore();
        }
        this.skillEffects.draw(c, g.time, ox, oy, g.player);
        // Telegraphs stay above all friendly decoration, including transient impacts.
        this.eliteHisses(g, ox, oy, false);
        this.eliteCharges(g, ox, oy);
        this.eliteJumps(g, ox, oy);
        this.eliteHisses(g, ox, oy, true);
        this.fallingKangaroos(g, ox, oy);
        this.healthBar();
        c.restore();
        if (this.noticeLife > 0) { c.save(); c.globalAlpha = Math.min(1, this.noticeLife * 3); this.box(W / 2 - 95, 70, 190, 32, '#303b2de8', 10); this.text(this.notice, W / 2, 86, 16, '#ffe3a1', 'center'); c.restore(); }
        if (g.bombFlash > 0) { c.fillStyle = `rgba(255,232,163,${g.bombFlash * .55})`; c.fillRect(0, 0, W, H); }
        this.chickenOverlay(g);
        this.chestArrows(g, ox, oy);
        this.hud(g);
        if (g.mode !== 'playing' && g.mode !== 'ready') this.buttons = [];
        if (g.mode === 'characters') this.characterPanel(g);
        this.centeredUI(() => {
            if (g.mode === 'leaderboard') this.rankPanel();
            if (g.mode === 'settings') this.settingsPanel();
            if (g.mode === 'chest') this.chestPanel(g);
            if (g.mode === 'details') this.detailsPanel(g);
            if (g.mode === 'choice')
                this.choices(g);
            else if (g.mode === 'paused')
                this.panel('稍息，' + characterConfig(g.characterId).name + '。', '', () => { this.button(426, 290, 320, 46, '继续生存', 'resume', true); this.button(426, 348, 320, 46, '能力与被动', 'details', true); });
            else if (g.mode === 'evolution')
                this.panel('进 化 完 成', ITEMS[g.lastEvolution].name + '  →  ' + ITEMS[g.lastEvolution].evo, () => { this.icon(g.lastEvolution, 560, 255, 54, true); this.text('现在，轮到它们害怕了。', 588, 333, 16, '#aeba98', 'center'); this.button(446, 379, 284, 45, '继续生存', 'resume', true); });
            else if (g.mode === 'over')
                this.panel(g.won ? '十分钟，猫还在。' : '这次先活到这里。', g.won ? '生存成功 / SURVIVED' : '挑战结束 / GAME OVER', () => { c.save(); c.globalAlpha = this.entrance(.12); this.text(`${this.time(g.time)}   ·   击败 ${g.kills}   ·   Lv.${g.level}`, 588, 282, 22, '#e9ead7', 'center'); this.text('最佳生存  ' + this.time(Math.max(this.best, g.time)), 588, 324, 13, '#aeba98', 'center'); c.restore(); c.save(); c.globalAlpha = this.entrance(.24); this.button(446, 369, 284, 46, '再来一局', 'start', true); c.restore(); });
            if (g.mode === 'evolution' && this.modeAge < .7) {
                c.save(); c.globalAlpha = (1 - this.modeAge / .7) * .8;
                for (let i = 0; i < 12; i++) {
                    const a = i * Math.PI / 6, r = 35 + this.modeAge * 145;
                    this.line(588 + Math.cos(a) * r, 282 + Math.sin(a) * r, 588 + Math.cos(a) * (r + 12), 282 + Math.sin(a) * (r + 12), '#ffe5a0', 3);
                }
                c.restore();
            }
            if (this.chestLife > 0) { c.save(); c.globalAlpha = Math.min(1, this.chestLife * 5); this.text('宝箱开启！', 588, 145 - (1 - this.chestLife / .6) * 10, 19, '#ffe5a0', 'center'); c.restore(); }
        });
        if (g.mode === 'paused') this.hud(g);
        if (g.mode === 'choice') this.abilityBar(g);
        this.experienceBar();
    }
    private auraVisual(x: number, y: number, radius: number, evolved: boolean, icon = false, time = 0) {
        const c = this.c, breath = .5 + .5 * Math.sin(time * 2.8);
        c.save(); c.translate(x, y);
        this.ellipse(0, 0, radius, radius, '#a99bd710');
        this.ellipse(0, 0, radius - 1, radius - 1, 'transparent', '#8977a57a', 1.5);
        c.globalAlpha = .28 + breath * .12;
        if (evolved) {
            // Broken inner border gives the evolved ward a silhouette, without expanding its hit area.
            for (let i = 0; i < 8; i++) {
                const a = i * Math.PI / 4 + time * .12;
                c.beginPath(); c.arc(0, 0, radius * .91, a, a + .43); strokePath(c, '#dac6e3', icon ? 2 : 4);
                const r = radius * .77, px = Math.cos(a + .22) * r, py = Math.sin(a + .22) * r;
                c.save(); c.translate(px, py); c.rotate(a + .22);
                this.poly([[-4,0],[0,-7],[4,0],[0,7]], '#e9e5b8', '#776d87');
                this.line(8, -3, 8, 3, '#e9e5b8', 2); c.restore();
            }
        } else {
            this.ellipse(0, 0, radius * (.8 + breath * .025), radius * (.8 + breath * .025), 'transparent', '#c4b5dd', 2);
            for (let i = 0; i < 4; i++) {
                const a = i * Math.PI / 2 + .4;
                this.ellipse(Math.cos(a) * radius * .84, Math.sin(a) * radius * .84, 2, 2, '#dfd2e8');
            }
        }
        c.restore();
    }
    private sonicBands(x: number, y: number, radius: number, angle: number, halfAngle: number, evolved: boolean, icon = false) {
        const c = this.c, spacing = icon ? 6 : evolved ? 19 : 15;
        c.save(); c.translate(x, y); c.rotate(angle); c.lineJoin = 'round'; c.lineCap = 'round';
        for (let i = 0; i < 3; i++) {
            const r = radius - i * spacing;
            if (r <= 1) continue;
            const thickness = Math.min(r * .38, icon ? 3 : evolved ? 12 - i * 2.2 : 6 - i * .8);
            // A tapered inner curve gives the wave a broad center and fine tips.
            c.beginPath(); c.arc(0, 0, r, -halfAngle, halfAngle);
            for (let step = 16; step >= 0; step--) {
                const t = step / 16, a = -halfAngle + t * halfAngle * 2;
                const inner = r - thickness * (.18 + .82 * Math.sin(Math.PI * t));
                c.lineTo(Math.cos(a) * inner, Math.sin(a) * inner);
            }
            c.closePath(); c.fillStyle = i === 0 ? '#e1fff1' : i % 2 ? '#9cdcc6' : '#c4f1dd'; c.fill();
            c.strokeStyle = icon ? '#548a76' : '#537d6f99'; c.lineWidth = icon ? .8 : evolved ? 1.7 : 1; c.stroke();
        }
        if (evolved && !icon) {
            c.globalAlpha *= .6;
            for (let i = 0; i < 5; i++) {
                const a = (i / 4 - .5) * halfAngle * 1.55;
                const r = Math.max(0, radius - 26 - (i % 2) * 9), flutter = Math.sin(radius * .1 + i * 2) * 3;
                c.save(); c.translate(Math.cos(a) * r, Math.sin(a) * r); c.rotate(a);
                c.beginPath(); c.moveTo(-8, flutter); c.quadraticCurveTo(-2, -4 + flutter, 6, 0);
                strokePath(c, '#c5e4d6', 2.5); c.restore();
            }
        }
        if (radius > spacing) {
            const r = Math.max(2, radius - spacing * 1.5), size = icon ? 1.8 : Math.min(3.5, radius * .035);
            for (const side of [-1, 1]) {
                const a = side * halfAngle * .6;
                this.ellipse(Math.cos(a)*r, Math.sin(a)*r, size*1.6, size, '#d8f8e9aa');
            }
        }
        c.restore();
    }
    honeyJar(x: number, y: number, scale: number, evolved = false) {
        const c = this.c; c.save(); c.translate(x, y); c.scale(scale, scale);
        c.lineWidth = 1.6; c.lineJoin = 'round';
        c.beginPath(); c.moveTo(-7,-11); c.quadraticCurveTo(-12,-8,-12,-3);
        c.lineTo(-11,8); c.quadraticCurveTo(-11,13,-6,13); c.lineTo(6,13);
        c.quadraticCurveTo(11,13,11,8); c.lineTo(12,-3); c.quadraticCurveTo(12,-8,7,-11); c.closePath();
        c.fillStyle = evolved ? '#d99b2e' : '#edb449'; c.fill(); c.strokeStyle = '#795328'; c.stroke();
        this.box(-8,5,16,5,evolved ? '#bf7d25' : '#d79a32',3);
        this.box(-10,-12,20,5,'#f7d987',2,'#795328');
        this.box(-12,-16,24,6,evolved ? '#ecce79' : '#f5dfaa',2,'#795328');
        this.line(-8,-14,7,-14,'#fff2c7',1.5);
        this.box(4,-10,4,9,'#ffdb70',2);
        this.ellipse(6,-1,2,2.5,'#ffdb70');
        this.line(-8,-5,-8,2,'#fff0b5',2);
        this.box(-6,-3,13,11,'#fff0bd',3,'#c9913c');
        this.text('蜜',.5,2.5,9,'#81591e','center');
        c.restore();
    }
    honeyGround(g: Game, ox: number, oy: number) {
        const c = this.c;
        for (const pool of g.honeyPools) {
            const x = pool.x + ox, y = pool.y + oy;
            if (x + pool.radius < 0 || x - pool.radius > W || y + pool.radius < 0 || y - pool.radius > H) continue;
            if (pool.fall > 0) { this.ellipse(x,y,pool.radius,pool.radius,'#e6b44c18','#c9a45755'); continue; }
            c.save(); c.globalAlpha = Math.min(1,pool.life * 3);
            const r = pool.radius, age = Math.max(0, g.time - pool.born - .35);
            // Stable scallops stay within 4% of the circular hit area, without random shimmer.
            c.beginPath();
            for (let i = 0; i <= 64; i++) {
                const a = i / 64 * Math.PI * 2;
                const edge = r * (.98 + .02 * Math.cos(a * 8 + (pool.evolved ? Math.sin(age * 2) * .5 : 0)));
                const px = x + Math.cos(a) * edge, py = y + Math.sin(a) * edge;
                if (i === 0) c.moveTo(px,py); else c.lineTo(px,py);
            }
            c.closePath(); c.fillStyle = pool.evolved ? '#d99a304d' : '#edb64a42'; c.fill();
            c.strokeStyle = pool.evolved ? '#a4763677' : '#bb832c88'; c.lineWidth = pool.evolved ? 3 : 1.5; c.stroke();
            this.ellipse(x+r*.12,y+r*.16,r*.66,r*.55,pool.evolved ? '#c8872426' : '#dca03322');
            this.ellipse(x-r*.26,y-r*.32,r*.3,r*.1,'#fff0b77d');
            this.ellipse(x+r*.37,y+r*.24,r*.17,r*.055,'#ffe4a066');
            c.lineWidth = 1;
            for (const [dx,dy,size] of [[-.48,.18,.055],[.2,-.42,.07],[.48,-.12,.04]]) {
                this.ellipse(x+r*dx,y+r*dy,r*size,r*size,'#ffe8a344','#c48c3b88',1);
            }
            if (age < .28) {
                c.save(); c.globalAlpha *= (1 - age / .28) * .55;
                c.beginPath(); c.arc(x, y, r * (.4 + easeOut(age / .28) * .5), 0, Math.PI * 2);
                c.strokeStyle = '#efd295'; c.lineWidth = 3; c.stroke(); c.restore();
            }
            if (pool.evolved) {
                const direction = Math.atan2(g.player.y - pool.y, g.player.x - pool.x);
                c.save(); c.translate(x, y); c.rotate(direction); c.lineCap = 'round';
                // Flow stays within each pool, aligned with its real movement toward the player.
                for (let i = 0; i < 3; i++) {
                    const flow = (age * .6 + i / 3) % 1, px = (flow - .5) * r;
                    c.globalAlpha = Math.min(1, pool.life * 3) * Math.sin(flow * Math.PI) * .42;
                    c.beginPath(); c.moveTo(px - r * .23, (i - 1) * r * .3);
                    c.bezierCurveTo(px - r * .1, (i - 1) * r * .3 - 8, px + r * .1, (i - 1) * r * .3 + 8, px + r * .23, (i - 1) * r * .3);
                    c.strokeStyle = '#f9dd91'; c.lineWidth = 3; c.stroke();
                }
                c.globalAlpha = Math.min(1, pool.life * 3) * .45;
                for (let i = 0; i < 4; i++) {
                    const a = i * Math.PI / 2 + .3, pulse = Math.sin(age * 3 + i) * .025;
                    this.ellipse(Math.cos(a) * r * .84, Math.sin(a) * r * .84, r * (.06 + pulse), r * .035, '#f5d480');
                }
                c.restore();
            }
            c.restore();
        }
        for (const wave of g.mamboWaves) {
            const age = g.time - wave.born, beat = .5 + .5 * Math.cos(age * Math.PI * 6);
            c.save(); c.beginPath(); c.rect(ANCHOR.x-wave.width/2,0,wave.width,H); c.clip();
            c.globalAlpha = Math.min(1, wave.life * 5);
            c.fillStyle = wave.evolved ? '#b59acb14' : '#8ed6d510'; c.fillRect(ANCHOR.x-wave.width/2,0,wave.width,H);
            this.line(ANCHOR.x-wave.width/2,0,ANCHOR.x-wave.width/2,H,'#ad8eba66',1.5);
            this.line(ANCHOR.x+wave.width/2,0,ANCHOR.x+wave.width/2,H,'#90bda466',1.5);
            if (wave.evolved) {
                for (let band = -1; band < Math.ceil(H / 120) + 1; band++) {
                    const yy = band * 120 + (age * 105) % 120;
                    for (let line = 0; line < 3; line++) {
                        c.beginPath(); c.moveTo(ANCHOR.x-wave.width*.47, yy+line*7);
                        c.quadraticCurveTo(ANCHOR.x, yy+line*7-12*beat, ANCHOR.x+wave.width*.47, yy+line*7);
                        c.strokeStyle = '#b997c532'; c.lineWidth = 1.5; c.stroke();
                    }
                }
            }
            const count = Math.min(18, Math.ceil(H / 55));
            for (let i = 0; i < count; i++) {
                const y = (i * H / count + age * 80) % H;
                const x = ANCHOR.x + Math.sin(i * 2.4 + age * 3) * wave.width * .32;
                c.save(); c.translate(x, y); c.rotate(Math.sin(age * 6 + i) * .14);
                const squash = wave.evolved ? beat * .2 : beat * .07;
                c.scale(1 + squash, 1 - squash);
                this.text(i % 2 ? '♪' : '♫', 0, 0, wave.evolved ? 21 : 16, ['#b08ac3','#75aa96','#cbb06a'][i%3], 'center'); c.restore();
            }
            c.restore();
        }
    }
    private tornadoProjectiles(g: Game, ox: number, oy: number) {
        const c = this.c;
        for (const wind of g.tornadoes) {
            const x = wind.x + ox, y = wind.y + oy, r = wind.radius;
            if (x + r < 0 || x - r > W || y + r < 0 || y - r > H) continue;
            const age = g.time - wind.born;
            c.save(); c.translate(x, y);
            c.globalAlpha = Math.min(1, age * 8, wind.life * 4);
            // Broad cap, narrow foot: translucent body leaves enemies visible through the funnel.
            c.beginPath(); c.moveTo(-r * .88, -r * .52);
            c.bezierCurveTo(-r * .65, -r * .12, -r * .32, r * .1, -r * .13, r * .67);
            c.quadraticCurveTo(0, r * .83, r * .18, r * .62);
            c.bezierCurveTo(r * .3, r * .12, r * .65, -r * .12, r * .88, -r * .52);
            c.bezierCurveTo(r * .65, -r * .82, -r * .65, -r * .82, -r * .88, -r * .52);
            c.fillStyle = wind.evolved ? '#eff9e878' : '#e1ecec66'; c.fill();
            c.strokeStyle = wind.evolved ? '#fff3bd8c' : '#c7e1e18c'; c.lineWidth = 2; c.stroke();
            const bands = wind.evolved ? 7 : 5;
            for (let i = 0; i < bands; i++) {
                const h = i / (bands - 1), width = r * (.17 + h * .71);
                const cy = r * (.6 - h * 1.12), spin = age * 5.5 + i * 1.3;
                c.beginPath(); c.ellipse(Math.sin(spin) * r * .035, cy, width, r * (.05 + h * .13), 0, spin, spin + Math.PI * 1.55);
                c.strokeStyle = wind.evolved && i % 2 === 0 ? '#ffe0a5cc' : '#e8ffffbd';
                c.lineWidth = (wind.evolved ? 3 : 2.5) + h; c.lineCap = 'round'; c.stroke();
                c.beginPath(); c.ellipse(0, cy, width * .94, r * (.05 + h * .13), 0, spin + Math.PI, spin + Math.PI * 1.7);
                c.strokeStyle = '#91ced28c'; c.lineWidth = 1.5; c.stroke();
            }
            c.restore();
        }
    }
    private dartProjectiles(g: Game, ox: number, oy: number) {
        const c = this.c;
        for (const dart of g.darts) {
            const x = dart.x + ox, y = dart.y + oy;
            if (x < -80 || x > W + 80 || y < -80 || y > H + 80) continue;
            c.save();
            c.globalAlpha = Math.min(1, (dart.life - dart.age) * 5);
            const direction = dart.age <= .55 ? 1 : -1;
            const heading = Math.atan2(dart.dy * direction, dart.dx * direction);
            c.translate(x, y);
            const speed = dart.speed * Math.abs(dart.age <= .55 * 2.25 ? 1 - dart.age / .55 : -1.25);
            drawShurikenWake(c, dart.radius, heading, dart.angle, speed, dart.evolved);
            c.rotate(dart.angle); c.scale(dart.radius / 21.22, dart.radius / 21.22);
            drawShuriken(c, dart.evolved);
            c.restore();
        }
    }
    foodProjectiles(g: Game, ox: number, oy: number) {
        const c = this.c;
        for (const b of g.bananas) {
            const x = b.x + ox, y = b.y + oy;
            if (x < -45 || x > W + 45 || y < -45 || y > H + 45) continue;
            const angle = Math.atan2(b.vy, b.vx), age = g.time - b.born;
            motionTail(c, x, y, angle, b.radius * 1.4, '#e4ca7b', b.evolved);
            c.save(); c.translate(x, y); c.rotate(angle); c.scale(b.radius / 5, b.radius / 5);
            if (b.evolved) {
                c.save(); c.globalAlpha *= .4;
                for (let i = 0; i < 2; i++) {
                    c.beginPath(); c.moveTo(-8-i*7, -5); c.quadraticCurveTo(-4-i*7, 4, -13-i*7, 6);
                    c.strokeStyle = '#e0be62'; c.lineWidth = 2; c.stroke();
                }
                c.restore();
            }
            // Wobble the fruit around its straight flight axis, never orbit around the player.
            c.rotate(Math.sin(age * (b.evolved ? 19 : 11)) * (b.evolved ? .38 : .12));
            c.beginPath(); c.moveTo(-5,-4); c.quadraticCurveTo(-4,5,6,2); c.quadraticCurveTo(1,9,-5,4); c.quadraticCurveTo(-8,0,-5,-4);
            c.fillStyle = '#ebcb65'; c.fill(); c.strokeStyle = '#715b39'; c.lineWidth = 1.3; c.stroke();
            this.line(-5,-4,-4,-6,'#71552c',1.5); c.restore();
        }
        for (const b of g.beans) {
            const x = b.x + ox, y = b.y + oy;
            if (x < -40 || x > W + 40 || y < -40 || y > H + 40) continue;
            const angle = Math.atan2(b.vy, b.vx), pulse = Math.sin((g.time - b.born) * 25);
            motionTail(c, x, y, angle, b.radius, '#aac582', b.evolved);
            c.save(); c.translate(x, y); c.rotate(angle);
            c.scale(b.evolved ? 1.5 + pulse * .08 : 1.08, b.evolved ? .78 : 1);
            this.ellipse(0,0,b.radius,b.radius,'#91b96b','#4d6841',1.5);
            c.beginPath(); c.moveTo(-b.radius*.35,-b.radius*.4); c.quadraticCurveTo(b.radius*.3,0,-b.radius*.2,b.radius*.35);
            c.strokeStyle = '#dfe6af'; c.lineWidth = 1.2; c.stroke(); c.restore();
        }
        for (const p of g.honeyPools) if (p.fall > 0) {
            const remaining = Math.min(1, p.fall / .35), progress = 1 - remaining;
            const offsetX = p.fallOffsetX ?? 0;
            const x = p.x + ox + offsetX * remaining, y = p.y + oy - 150 * (1 - progress * progress);
            if (x < -60 || x > W + 60 || y < -180 || y > H + 60) continue;
            c.save(); c.translate(x, y); c.rotate(-offsetX / 120 * .4 * remaining + Math.sin(progress * 4.2) * .12);
            this.honeyJar(0,0,Math.max(.6,p.initialRadius/50),p.evolved); c.restore();
        }
    }
    chestArrows(g: Game, ox: number, oy: number) {
        for (const d of g.drops) {
            if (!d.chest) continue;
            const x = d.x + ox, y = d.y + oy;
            if (x >= 14 && x <= W - 14 && y >= 14 && y <= H - 14) continue;
            const dx = x - ANCHOR.x, dy = y - ANCHOR.y;
            const t = Math.min(dx < 0 ? (24 - ANCHOR.x) / dx : dx > 0 ? (W - 24 - ANCHOR.x) / dx : Infinity,
                dy < 0 ? (70 - ANCHOR.y) / dy : dy > 0 ? (H - 26 - ANCHOR.y) / dy : Infinity);
            const px = ANCHOR.x + dx * t, py = ANCHOR.y + dy * t;
            const c = this.c; c.save(); c.translate(px, py); c.rotate(Math.atan2(dy, dx));
            this.poly([[12,0],[-6,-8],[-3,0],[-6,8]], '#ffe59b', '#54412c'); c.restore();
            this.box(px - 9, py + 12, 18, 13, '#d7a442', 3, '#54412c');
            this.line(px,py+15,px,py+21,'#fff0b5',3);
        }
    }
    chestPanel(g: Game) {
        this.backdrop();
        const c = this.c, count = g.chestRewards.length, age = g.chestAge, done = age >= g.chestDuration;
        const color = count === 5 ? '#ffe8a0' : count === 3 ? '#d4c5ff' : '#d6e9b2';
        this.box(298, 111, 582, 370, '#202a20', 18, color);
        this.text(count === 5 ? '金光满箱' : count === 3 ? '惊喜三连' : '宝箱开启', 588, 151, 27, '#e9ead7', 'center', 800);
        const open = Math.min(1, Math.max(0, (age - .3) * 2));
        c.save(); c.beginPath(); c.rect(305,178,568,120); c.clip();
        if (count > 1) for (let i = 0; i < (count === 5 ? 20 : 8); i++) {
            const a = i * Math.PI * 2 / (count === 5 ? 20 : 8) + age * .3;
            c.globalAlpha = .15 + open * .2;
            this.line(588 + Math.cos(a)*38,236+Math.sin(a)*25,588+Math.cos(a)*160,236+Math.sin(a)*110,color,count === 5 ? 5 : 2);
        }
        c.globalAlpha = 1;
        this.ellipse(588,266,58,9,'#111b17');
        this.box(550,223,76,42,count === 5 ? '#c99e46' : '#977548',6,color);
        c.save(); c.translate(550,223); c.rotate(-open*.42); this.box(0,-19-open*12,76,24,count===5?'#e8c96f':'#b79a62',6,color); c.restore();
        this.box(582,235,12,16,color,2);
        if (count === 5) for (let i=0;i<18;i++) {
            const x=345+(i*83%480), y=180+(i*37+age*30)%102;
            this.text('✦',x,y,10+i%3*3,color,'center');
        }
        c.restore();
        const width = count === 5 ? 100 : count === 3 ? 156 : 240, gap = 10, start = 588 - (count*width+(count-1)*gap)/2;
        g.chestRewards.forEach((r,i) => {
            const visible = done || age >= .7+i*(count===5?.65:.55), x=start+i*(width+gap);
            this.box(x,300,width,112,'#2c3829',9,visible ? color : '#566147');
            if (!visible) { this.text('✦',x+width/2,352,24,'#aeba98','center'); return; }
            this.icon(r.id,x+width/2-18,310,36,r.kind==='evolution' || g.evolved[r.id]);
            this.text(r.kind==='heal'?'生命恢复':r.kind==='evolution'?ITEMS[r.id].evo!:ITEMS[r.id].name,x+width/2,365,count===5?12:15,'#e9ead7','center');
            this.text(r.kind==='heal'?'+30 生命':r.kind==='evolution'?'进化完成':`Lv.${r.level-1} → ${r.level}`,x+width/2,391,12,color,'center');
        });
        this.buttons = [{ x: 0, y: 0, w: W, h: H, action: 'chest' }];
    }
    private rankPanel() {
        const c = this.c, board = this.leaderboard;
        this.backdrop();
        this.box(306, 61, 560, 457, '#202a20', 16, '#566147');
        this.text('排行榜', 330, 96, 23, '#e9ead7', 'left', 800);
        this.closeButton(788, 79, 'leaderboard:close');
        this.line(326, 122, 846, 122, '#465440', 1);
        const row = (y: number, rank: number | undefined, score: number | undefined, nickname: string, avatar: string, mine = false) => {
            this.box(326, y, 520, 52, mine ? '#414d36' : '#2c3829', 9, mine ? '#aeba98' : '#566147');
            const color = rank === 1 ? '#efd084' : rank === 2 ? '#d5ded7' : rank === 3 ? '#d7a85f' : '#aeba98';
            if (rank && rank <= 3) this.ellipse(355, y + 26, 17, 17, '#35432f', color, 2);
            this.text(rank === undefined ? '—' : String(rank), 355, y + 27, 15, color, 'center', 800);
            c.save(); c.beginPath(); c.arc(399, y + 26, 18, 0, Math.PI * 2); c.clip();
            this.box(381, y + 8, 36, 36, '#465440', 0);
            let image = avatar ? this.rankImages.get(avatar) : undefined;
            if (avatar && !image) { image = new Image(); image.referrerPolicy = 'no-referrer'; image.src = avatar; this.rankImages.set(avatar, image); }
            if (image?.complete && image.naturalWidth) {
                const side = Math.min(image.naturalWidth, image.naturalHeight);
                c.drawImage(image, (image.naturalWidth - side) / 2, (image.naturalHeight - side) / 2, side, side, 381, y + 8, 36, 36);
            } else { this.ellipse(399, y + 21, 6, 6, '#aeba98'); this.ellipse(399, y + 40, 13, 12, '#aeba98'); }
            c.restore();
            c.save(); c.beginPath(); c.rect(430, y, 290, 52); c.clip();
            this.text(nickname || '—', 430, y + 27, 17, '#e9ead7'); c.restore();
            this.text(score === undefined ? '—' : String(score), 830, y + 27, 17, '#e9ead7', 'right', 800);
        };
        this.scrollRank(0);
        c.save(); c.beginPath(); c.rect(326, 132, 520, 310); c.clip();
        board.rows.forEach((item, i) => { const y = 132 + i * 58 - this.rankScroll; if (y + 52 >= 132 && y < 442) row(y, item.rank, item.score, item.nickname, item.avatar); });
        c.restore();
        if (board.loading) {
            c.save(); c.strokeStyle = '#c1de7a'; c.lineWidth = 3; c.beginPath(); c.arc(588, 282, 13, this.clock * 5, this.clock * 5 + 4.5); c.stroke(); c.restore();
        } else if (board.failed) {
            this.button(562, 260, 52, 44, '↻', 'leaderboard:retry', true);
        }
        const total = board.rows.length * 58;
        if (total > 310) { const height = Math.max(16, 310 * 310 / total); this.box(851, 132 + (310 - height) * this.rankScroll / (total - 310), 3, height, '#aeba98', 1); }
        this.line(326, 452, 846, 452, '#566147', 1);
        row(460, board.mine?.ranked ? board.mine.rank : undefined, board.mine?.ranked ? board.mine.score : undefined, board.profile?.nickname ?? '', board.profile?.avatar ?? '', true);
    }
    resetDetails() { this.detailsScroll = 0; this.detailsMaxScroll = 0; this.hover = this.pressed = ''; }
    scrollDetails(delta: number) {
        this.detailsScroll = Math.max(0, Math.min(this.detailsMaxScroll, this.detailsScroll + delta / this.modalScale));
    }
    detailsContains(x: number, y: number) {
        const v = this.detailsViewport;
        return x >= v.x && x <= v.x + v.w && y >= v.y && y <= v.y + v.h;
    }
    private detailsPanel(g: Game) {
        const c = this.c, v = this.detailsLocalViewport;
        this.backdrop();
        this.box(306, 61, 560, 457, '#202a20', 16, '#566147');
        this.text('能力与被动', 330, 96, 23, '#e9ead7', 'left', 800);
        this.closeButton(788, 79, 'details:close');
        this.line(326, 122, 846, 122, '#465440', 1);
        // Measure with the same font used to draw, so long descriptions never overflow.
        const wrap = (value: string, width: number, size: number) => {
            c.font = `600 ${size}px "PingFang SC","Microsoft YaHei",sans-serif`;
            const lines: string[] = [];
            let line = '';
            for (const char of value) {
                if (line && c.measureText(line + char).width > width) { lines.push(line); line = ''; }
                line += char;
            }
            if (line) lines.push(line);
            return lines;
        };
        type Entry = { id: number; title: string[]; effect: string[]; recipe: string[]; height: number };
        const groups = [
            { label: '能力', empty: '尚未获得能力', ids: g.weapons },
            { label: '被动', empty: '尚未获得被动', ids: g.passives },
        ].map(group => ({ ...group, rows: group.ids.map(id => {
            const item = ITEMS[id];
            const title = wrap(`${g.evolved[id] ? item.evo : item.name} · ${item.maxLevel ? `${g.levels[id]}/${item.maxLevel} 级` : '不可升级'}`, 416, 16);
            const effect = wrap(g.description(id) + (item.kind === 'weapon' ? ` · 本局伤害${Math.round(g.weaponDamage[id])}` : '') + (item.upgrades && !g.evolved[id] && g.levels[id] < item.maxLevel ? ` · 下一级：${item.upgrades[g.levels[id]]}` : ''), 474, 13);
            const recipe = !item.evo ? [] : wrap(g.evolved[id]
                ? '已进化 · 满级能力'
                : `进化：${item.name}${item.maxLevel}级 → ${item.evo}`, 474, 12);
            return { id, title, effect, recipe, height: 24 + Math.max(36, title.length * 22) + 8 + effect.length * 20 + (recipe.length ? 8 + recipe.length * 18 : 0) } satisfies Entry;
        }) }));
        const contentHeight = groups.reduce((height, group) => height + 38 + (group.rows.length ? group.rows.reduce((sum, row) => sum + row.height + 10, 0) : 42), 0);
        this.detailsMaxScroll = Math.max(0, contentHeight - v.h);
        this.scrollDetails(0);
        c.save(); c.beginPath(); c.rect(v.x, v.y, v.w, v.h); c.clip();
        let y = v.y - this.detailsScroll;
        for (const group of groups) {
            this.text(group.label, v.x + 4, y + 18, 14, '#9bad86');
            y += 38;
            if (!group.rows.length) { this.text(group.empty, v.x + 14, y + 14, 13, '#aeba98'); y += 42; }
            for (const row of group.rows) {
                if (y + row.height >= v.y && y <= v.y + v.h) {
                    this.box(v.x, y, 502, row.height, '#2c3829', 9);
                    this.icon(row.id, v.x + 14, y + 12, 36, g.evolved[row.id]);
                    row.title.forEach((line, index) => this.text(line, v.x + 62, y + 23 + index * 22, 16, '#e9ead7'));
                    let lineY = y + 12 + Math.max(36, row.title.length * 22) + 18;
                    for (const line of row.effect) { this.text(line, v.x + 14, lineY, 13, '#d3dbc4'); lineY += 20; }
                    if (row.recipe.length) lineY += 8;
                    for (const line of row.recipe) { this.text(line, v.x + 14, lineY, 12, '#aeba98'); lineY += 18; }
                }
                y += row.height + 10;
            }
        }
        c.restore();
        if (this.detailsMaxScroll > 0) {
            const thumb = Math.max(30, v.h * v.h / contentHeight);
            this.box(v.x + v.w - 7, v.y, 4, v.h, '#35432f', 2);
            this.box(v.x + v.w - 7, v.y + this.detailsScroll / this.detailsMaxScroll * (v.h - thumb), 4, thumb, '#9bad86', 2);
        }
    }
    time(t: number) { return `${Math.floor(t / 60).toString().padStart(2, '0')}:${Math.floor(t % 60).toString().padStart(2, '0')}`; }
    private characterPanel(g: Game) {
        const c = this.c, portrait = W / H < 1.45;
        const width = portrait ? 540 : 1120, height = portrait ? 918 : 550;
        const scale = Math.min(1, W * .84 / width, H * .82 / height);
        const left = (W - width * scale) / 2, top = (H - height * scale) / 2;
        this.buttons = []; this.backdrop();
        c.save(); c.translate(left, top); c.scale(scale, scale);
        this.uiOffset = { x: left, y: top }; this.uiScale = scale;
        this.box(0, 6, width, height, '#ba802544', 28);
        this.box(0, 0, width, height, '#202a20', 28, '#566147');
        this.text('互动', 28, 42, 30, '#e9ead7', 'left', 900);
        this.closeButton(width - 80, 22, 'characters:cancel');
        const infoW = portrait ? 232 : 260;
        const image = (source: HTMLImageElement, x: number, y: number, w: number, h: number) => {
            c.save(); c.beginPath(); c.roundRect(x, y, w, h, 14); c.clip();
            this.box(x, y, w, h, '#35432f', 14);
            if (source.complete && source.naturalWidth) {
                const ratio = Math.max(w / source.naturalWidth, h / source.naturalHeight);
                const dw = source.naturalWidth * ratio, dh = source.naturalHeight * ratio;
                c.drawImage(source, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
            }
            c.restore();
        };
        this.box(24, 86, infoW, portrait ? 168 : 178, '#2c3829', 18, '#566147');
        this.text('本 Toy 作者', 40, 111, 17, '#aeba98');
        image(this.authorImage, 40, 132, 60, 60);
        this.text('火山哥哥', 114, 161, 23, '#e9ead7');
        this.button(40, portrait ? 204 : 210, infoW - 32, 38, '查看主页', 'interaction:author', true);
        const vx = portrait ? 284 : 24, vy = portrait ? 86 : 282;
        this.box(vx, vy, infoW, portrait ? 168 : 206, '#2c3829', 18, '#566147');
        this.text('开发记录', vx + 16, vy + 25, 17, '#aeba98');
        const coverX = vx + 16, coverY = vy + 46, coverW = infoW - 32, coverH = portrait ? 108 : 144;
        image(this.developmentImage, coverX, coverY, coverW, coverH);
        const playX = coverX + coverW / 2, playY = coverY + coverH / 2;
        this.ellipse(playX, playY, 25, 25, '#202a20bb');
        this.poly([[playX - 6, playY - 12], [playX - 6, playY + 12], [playX + 13, playY]], '#fffdf4', '');
        this.buttons.push({ x: coverX * scale + left, y: coverY * scale + top, w: coverW * scale, h: coverH * scale, action: 'interaction:video' });
        const rx = portrait ? 24 : 308, ry = portrait ? 274 : 86;
        const rw = width - rx - 24, columns = portrait ? 2 : 4, gap = 12;
        const cardW = (rw - gap * (columns - 1)) / columns, cardHeight = portrait ? 270 : 354;
        this.text('选择角色', rx, ry + 18, 24, '#e9ead7');
        CHARACTERS.forEach((character, index) => {
            const x = rx + index % columns * (cardW + gap);
            const y = ry + 48 + Math.floor(index / columns) * (cardHeight + gap), center = x + cardW / 2;
            const unlocked = canUseCharacter(character.id, this.interaction.access);
            const reward = character.id === 'banana-cat' ? this.interaction.banana
                : character.id === 'salary-cat' ? this.interaction.salary : character.id === 'dai-cat' ? this.interaction.hite : undefined;
            this.box(x, y, cardW, cardHeight, '#2c3829', 18, character.id === g.characterId ? '#9bad86' : '#566147');
            c.save(); c.globalAlpha = unlocked ? 1 : .5;
            const sprite = character.id === 'salary-cat' ? playerAnimationSprite(character.id, this.clock, 0, 0, false) : undefined;
            this.character(character.sprite, center, y + (portrait ? 51 : 70), portrait ? .85 : 1, false, 0, 0, 0, false, 0, sprite);
            c.restore();
            this.text(character.name, center, y + (portrait ? 99 : 124), 22, '#e9ead7', 'center', 800);
            this.icon(character.initialWeapon, center - 15, y + (portrait ? 113 : 143), 30);
            this.text(ITEMS[character.initialWeapon].name, center, y + (portrait ? 161 : 194), 17, '#e9ead7', 'center');
            const lines = !REQUIRE_CHARACTER_INTERACTION ? ['自由使用']
                : character.id === 'hakimi' ? ['初始解锁']
                : character.id === 'banana-cat' ? ['开发视频', '点赞 · 投币 · 收藏']
                : character.id === 'salary-cat' ? ['收藏开发视频', '解锁月薪猫'] : ['关注作者', '解锁呆猫'];
            lines.forEach((line, i) => this.text(line, center, y + (portrait ? 184 : 227) + i * 20, 14, '#aeba98', 'center'));
            if (REQUIRE_CHARACTER_INTERACTION && reward && !unlocked) {
                const status = reward.pending ? '正在验证…' : reward.error;
                if (status) this.text(status, center, y + cardHeight - 52, 12, '#edcc95', 'center');
            }
            this.button(x + 8, y + cardHeight - 43, cardW - 16, 32, unlocked ? '使用角色' : '前往解锁', 'character:' + character.id, true);
        });
        const error = this.interaction.navigationError;
        if (error) this.text(error, 24, height - 16, 13, '#edcc95');
        if (REQUIRE_CHARACTER_INTERACTION) this.button(width - 124, height - 33, 100, 25, '重新验证', 'interaction:retry');
        c.restore(); this.uiOffset = { x: 0, y: 0 }; this.uiScale = 1;
    }
    private abilityBar(g: Game) {
        const width = 238, x = 16, y = 19;
        this.box(x, y, width, 44, '#202a20', 8, '#566147');
        for (let slot = 0; slot < 5; slot++) {
            const left = x + 8 + slot * 46, id = g.weapons[slot];
            if (id === undefined) { this.box(left, y + 7, 30, 30, '#35432f', 6); continue; }
            this.icon(id, left, y + 7, 30, g.evolved[id]);
            this.text(g.evolved[id] ? '★' : String(g.levels[id]), left + 36, y + 30, 10, '#e9ead7', 'center');
        }
    }
    hud(g: Game) {
        this.text(this.time(g.time), W / 2, 35, 27, '#303a2d', 'center', 800);
        this.text('击败 ' + g.kills, W / 2, 63, 15, '#39442f', 'center');
        this.abilityBar(g);
        const rankX = W - 170;
        this.button(rankX, 20, 51, 29, '', 'leaderboard');
        this.box(rankX + 12, 33, 8, 9, '#e9ead7', 1);
        this.box(rankX + 22, 26, 8, 16, '#e9ead7', 1);
        this.box(rankX + 32, 36, 8, 6, '#e9ead7', 1);
        const settingsX = W - 114, giftX = W - 58;
        this.button(settingsX, 20, 51, 29, '', 'settings');
        const canChoose = g.mode === 'ready' || g.mode === 'playing' || g.mode === 'paused';
        if (canChoose) this.button(giftX, 20, 51, 29, '', 'characters');
        else this.box(giftX, 20, 51, 29, '#35432f', 8);
        const ink = '#e9ead7', c = this.c;
        c.save(); c.globalAlpha = canChoose ? 1 : .35;
        this.box(giftX+15, 31, 22, 13, '#d7a85f', 2);
        this.box(giftX+13, 28, 26, 5, '#efd084', 1);
        this.line(giftX+26,28,giftX+26,44,ink,3);
        this.ellipse(giftX+22,26,4,3,'#d7a85f',ink,1.6);
        this.ellipse(giftX+30,26,4,3,'#d7a85f',ink,1.6);
        c.restore();
        c.save(); c.translate(settingsX + 25.5, 34.5);
        for (let i = 0; i < 8; i++) { c.rotate(Math.PI / 4); this.box(-2, -12, 4, 6, '#e9ead7', 1); }
        this.ellipse(0, 0, 9, 9, '#e9ead7'); this.ellipse(0, 0, 4, 4, '#c1de7a'); c.restore();
    }

    backdrop() { this.c.fillStyle = '#1e261cc9'; this.c.fillRect(-this.uiOffset.x / this.uiScale, -this.uiOffset.y / this.uiScale, W / this.uiScale, H / this.uiScale); }
    panel(title: string, subtitle: string, body: () => void) { this.backdrop(); this.c.save(); this.c.globalAlpha = this.entrance(); this.box(316, 126, 545, 332, '#202a20', 18, '#566147'); this.text(title, 588, 183, 31, '#e9ead7', 'center', 800); this.text(subtitle, 588, 222, 13, '#aeba98', 'center'); body(); this.c.restore(); }
    choices(g: Game) {
        this.backdrop();
        const width = 170, gap = 14, total = g.choices.length * width + (g.choices.length - 1) * gap, start = 588 - total / 2;
        const center = 588;
        this.c.save(); this.c.globalAlpha = this.entrance();
        this.text(`等级 ${g.level}`, center, 140, 28, '#e9ead7', 'center', 800);
        this.c.restore();
        g.choices.forEach((id, i) => {
            const x = start + i * (width + gap), item = ITEMS[id];
            this.c.save(); this.c.globalAlpha = this.entrance(i * .055);
            this.box(x, 180, width, 212, this.hover === 'pick:' + id ? '#414d36' : '#2c3829', 12, '#566147');
            this.icon(id, x + 15, 200, 35, g.evolved[id]);
            this.text(item.maxLevel === 0 ? '一次性 · 不可升级' : g.levels[id] ? `lv.${g.levels[id]} → lv.${g.levels[id] + 1}` : '新！', x + width - 12, 218, 12, item.color, 'right');
            this.text(item.name, x + 18, 268, 20, '#e9ead7');
            const lines = (item.upgrades?.[g.levels[id]] ?? item.desc).match(/.{1,12}/gu) ?? [];
            lines.forEach((line, j) => this.text(line, x + 18, 305 + j * 18, 11, '#d3dbc4'));
            this.c.restore();
            this.buttons.push({ x: x * this.uiScale + this.uiOffset.x, y: 180 * this.uiScale + this.uiOffset.y, w: width * this.uiScale, h: 212 * this.uiScale, action: 'pick:' + id });
        });
    }
    private healthBar() {
        const x = ANCHOR.x - 28, y = ANCHOR.y + 13;
        const value = Math.max(0, Math.min(1, this.hp));
        this.box(x, y, 56, 8, '#263122', 4);
        if (value > 0) this.box(x + 2, y + 2, 52 * value, 4, value <= .25 ? '#f07868' : '#e7a394', 2);
    }
    private experienceOrb(x: number, y: number, value: number) {
        const radius = value >= 16 ? 8 : value >= 4 ? 6.5 : 5.5;
        this.ellipse(x, y + radius + 1, radius, 2, '#254b352d');
        this.ellipse(x, y, radius + 3, radius + 3, '#b9f77b26');
        this.ellipse(x, y, radius, radius, '#8bd65e', '#456d39', 1);
        this.ellipse(x, y - .7, radius - 1.3, radius - 1.3, '#b9ee80');
        this.ellipse(x - radius * .3, y - radius * .35, radius * .3, radius * .24, '#f0ffd4');
    }
    // Preserve the original millet artwork for future use; gameplay renders experience orbs.
    private millet(x: number, y: number) {
        const c = this.c;
        c.save();
        c.translate(x, y);
        c.rotate(.5);
        this.ellipse(.7, 1, 4.2, 7.1, '#62472030');
        this.ellipse(0, 0, 4.1, 7, '#e9bd54', '#96713a', 1);
        this.ellipse(-1.1, -1.7, 1.6, 3.8, '#ffe49a');
        c.beginPath(); c.moveTo(.5, -4.3); c.quadraticCurveTo(2, 0, .7, 4.6);
        c.strokeStyle = '#bc8e42'; c.lineWidth = .7; c.stroke();
        this.ellipse(-.8, -4, .8, 1.2, '#fff0bc');
        c.restore();
    }
    private experienceBar() {
        const c = this.c;
        c.fillStyle = '#35432f';
        c.fillRect(0, 0, W, 8);
        c.fillStyle = '#bed984';
        c.fillRect(0, 0, W * Math.max(0, Math.min(1, this.xp)), 8);
    }
}
