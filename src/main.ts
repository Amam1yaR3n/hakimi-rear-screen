import './style.css';
import { Game } from './game';
import { Input } from './input';
import { Renderer } from './render';
import { Sound } from './audio';
import { W, H, resizeViewport } from './config';
const canvas = document.querySelector('canvas')!;
const context = canvas.getContext('2d')!;
const game = new Game(), input = new Input(), sound = new Sound(), render = new Renderer(context);
let best = 0;
try {
    best = Number(localStorage.getItem('hakimi.best')) || 0;
    const volume = localStorage.getItem('hakimi.volume');
    sound.setVolume(volume !== null && Number.isFinite(Number(volume)) ? Number(volume) : localStorage.getItem('hakimi.muted') === 'true' ? 0 : 1);
}
catch { }
render.best = best;
function resize() {
    input.reset();
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(1, rect.width), height = Math.max(1, rect.height);
    resizeViewport(width, height);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    context.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    render.draw(game, 0);
}
resize();
window.addEventListener('resize', resize);
new ResizeObserver(resize).observe(canvas);
game.onEffect = (kind, x, y) => render.effect(kind, x, y);
game.onSound = k => sound.play(k);
let detailsReturnMode: 'settings' | 'playing' = 'playing';
let settingsReturnMode: 'ready' | 'playing' | 'paused' = 'ready';
function openDetails() {
    if (game.mode !== 'playing' && game.mode !== 'paused') return;
    detailsReturnMode = 'playing';
    game.mode = 'details';
    render.resetDetails();
}
let busy = false;
async function action(id: string) {
    if (busy)
        return;
    input.reset(game.mode === 'choice' && id.startsWith('pick:'));
    sound.unlock(); sound.play('ui');
    if (id === 'settings' && (game.mode === 'ready' || game.mode === 'playing' || game.mode === 'paused')) {
        settingsReturnMode = game.mode; game.mode = 'settings'; input.keys.clear(); return;
    }
    if (id === 'settings:details' && game.mode === 'settings') {
        detailsReturnMode = 'settings'; game.mode = 'details';
        input.keys.clear(); render.resetDetails(); return;
    }
    if ((id === 'details:close' || id === 'resume') && game.mode === 'details') {
        if (detailsDrag) {
            const pointerId = detailsDrag.id; detailsDrag = undefined;
            if (canvas.hasPointerCapture(pointerId)) canvas.releasePointerCapture(pointerId);
        }
        input.reset(); input.calibrate(); render.hover = render.pressed = '';
        game.mode = detailsReturnMode;
        if (game.mode === 'playing') game.checkLevel();
        return;
    }
    if (id === 'settings:close' && game.mode === 'settings') {
        if (volumeDrag !== undefined && canvas.hasPointerCapture(volumeDrag)) canvas.releasePointerCapture(volumeDrag);
        volumeDrag = undefined;
        game.mode = settingsReturnMode === 'playing' && document.hidden ? 'paused' : settingsReturnMode;
        input.reset(); input.calibrate();
        if (game.mode === 'playing') game.checkLevel();
        return;
    }
    if (id === 'start') {
        busy = true;
        sound.unlock();
        game.start();
        void input.enable().finally(() => { busy = false; });
    }
    if (id === 'chest') { game.advanceChest(); if (game.mode === 'playing') input.calibrate(); }
    if (id === 'details') openDetails();
    if (id === 'pause' && game.mode === 'playing')
        game.mode = 'paused';
    if (id === 'resume' && (game.mode === 'paused' || game.mode === 'evolution')) {
        if (detailsDrag) {
            const pointerId = detailsDrag.id;
            detailsDrag = undefined;
            if (canvas.hasPointerCapture(pointerId)) canvas.releasePointerCapture(pointerId);
        }
        input.keys.clear();
        input.calibrate();
        game.mode = 'playing';
        game.checkLevel();
    }
    if (id.startsWith('pick:')) {
        game.upgrade(Number(id.split(':')[1]));
        input.reset(true); input.calibrate();
    }
}
function point(e: { clientX: number; clientY: number }) { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; }
let volumeDrag: number | undefined;
const movementPointers = new Set<number>();
function setVolumeAt(x: number) {
    const track = render.volumeTrack;
    sound.unlock(); sound.setVolume((x - track.x) / track.w); render.volume = sound.volume;
    try { localStorage.setItem('hakimi.volume', String(sound.volume)); } catch { }
}
let detailsDrag: { id: number; lastY: number } | undefined;
const buttonAt = (p: { x: number; y: number }) => render.buttons.find(b => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
canvas.addEventListener('pointermove', e => {
    const p = point(e);
    if (input.joystick?.id === e.pointerId) { input.move(e.pointerId, p.x, p.y); return; }
    if (volumeDrag === e.pointerId && game.mode === 'settings') { setVolumeAt(p.x); return; }
    if (detailsDrag?.id === e.pointerId && game.mode === 'details') {
        render.scrollDetails(detailsDrag.lastY - p.y);
        detailsDrag.lastY = p.y;
        return;
    }
    render.hover = buttonAt(p)?.action ?? '';
    canvas.style.cursor = render.hover ? 'pointer' : 'default';
});
canvas.addEventListener('pointerdown', e => {
    const p = point(e);
    if (detailsDrag) return;
    const track = render.volumeTrack;
    if (game.mode === 'settings' && p.x >= track.x - 16 && p.x <= track.x + track.w + 16 && p.y >= track.y && p.y <= track.y + track.h) {
        volumeDrag = e.pointerId; canvas.setPointerCapture(e.pointerId); render.pressed = ''; setVolumeAt(p.x); return;
    }
    if (game.mode === 'details' && render.detailsContains(p.x, p.y) && !detailsDrag) {
        detailsDrag = { id: e.pointerId, lastY: p.y };
        canvas.setPointerCapture(e.pointerId);
        render.pressed = '';
        return;
    }
    render.pressed = buttonAt(p)?.action ?? '';
    if (game.mode === 'playing' && e.pointerType !== 'mouse' && !render.pressed && !input.joystick) {
        movementPointers.add(e.pointerId);
        input.begin(e.pointerId, p.x, p.y, 48 * W / canvas.getBoundingClientRect().width);
        canvas.setPointerCapture(e.pointerId);
    }
});
const cancelPointer = (e: PointerEvent) => {
    movementPointers.delete(e.pointerId);
    input.end(e.pointerId);
    if (volumeDrag === e.pointerId) volumeDrag = undefined;
    if (detailsDrag?.id === e.pointerId) detailsDrag = undefined;
    render.pressed = '';
};
window.addEventListener('pointerup', cancelPointer);
canvas.addEventListener('pointercancel', cancelPointer);
canvas.addEventListener('lostpointercapture', cancelPointer);
canvas.addEventListener('pointerup', e => {
    if (movementPointers.delete(e.pointerId)) {
        input.end(e.pointerId);
        if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
        render.pressed = ''; return;
    }
    if (volumeDrag === e.pointerId) {
        setVolumeAt(point(e).x); volumeDrag = undefined;
        if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
        render.pressed = ''; return;
    }
    if (detailsDrag?.id === e.pointerId) {
        detailsDrag = undefined;
        if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
        render.pressed = '';
        return;
    }
    const pressed = render.pressed;
    render.pressed = '';
    const b = buttonAt(point(e));
    if (game.mode === 'ready') { void action(b?.action ?? 'start'); return; }
    if (game.mode === 'chest') { void action('chest'); return; }
    if (b && (game.mode !== 'details' || pressed === b.action)) void action(b.action);
});
canvas.addEventListener('wheel', e => {
    if (game.mode !== 'details') return;
    e.preventDefault();
    const p = point(e);
    if (!render.detailsContains(p.x, p.y)) return;
    const scale = e.deltaMode === 1 ? 20 : e.deltaMode === 2 ? render.detailsViewport.h : H / canvas.getBoundingClientRect().height;
    render.scrollDetails(e.deltaY * scale);
}, { passive: false });
window.addEventListener('keydown', e => {
    if (game.mode === 'settings') {
        input.keys.clear();
        if (e.key === 'Escape') { e.preventDefault(); void action('settings:close'); }
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            e.preventDefault(); const track = render.volumeTrack;
            setVolumeAt(track.x + track.w * (sound.volume + (e.key === 'ArrowRight' ? .05 : -.05)));
        }
        return;
    }
    if (game.mode === 'details') {
        const delta = e.key === 'ArrowDown' ? 36 : e.key === 'ArrowUp' ? -36 : e.key === 'PageDown' ? 320 : e.key === 'PageUp' ? -320 : e.key === 'Home' ? -Infinity : e.key === 'End' ? Infinity : undefined;
        input.keys.delete(e.key.toLowerCase());
        if (delta !== undefined) { e.preventDefault(); render.scrollDetails(delta); return; }
        if (e.key === 'Tab') { e.preventDefault(); render.hover = 'details:close'; return; }
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') { e.preventDefault(); void action('details:close'); return; }
    }
    if (game.mode === 'ready' && ['w', 'a', 's', 'd', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) void action('start'); if (e.key === 'Escape') {
    if (game.mode === 'playing')
        game.mode = 'paused';
    else if (game.mode === 'paused' || game.mode === 'details')
        void action('resume');
} });
document.addEventListener('visibilitychange', () => { if (document.hidden) input.reset(); if (document.hidden && game.mode === 'playing')
    game.mode = 'paused'; });
window.addEventListener('blur', () => { if (game.mode === 'playing')
    game.mode = 'paused'; });
let previous = performance.now(), accumulator = 0;
function frame(now: number) { const elapsed = Math.min(.1, (now - previous) / 1000); previous = now; accumulator += elapsed; while (accumulator >= 1 / 60) {
    if (game.mode !== 'playing') input.reset(game.mode === 'choice');
    game.tick(1 / 60, input.read(1 / 60));
    if (game.mode !== 'playing') input.reset(game.mode === 'choice');
    accumulator -= 1 / 60;
} if (game.mode === 'over' && game.time > best) {
    best = game.time;
    render.best = best;
    try {
        localStorage.setItem('hakimi.best', String(best));
    }
    catch { }
} render.volume = sound.volume; render.muted = sound.muted; render.draw(game, elapsed); if (game.mode === 'playing') render.drawJoystick(input.joystick); requestAnimationFrame(frame); }
requestAnimationFrame(frame);
// Readable development hook for deterministic browser verification; omitted in production.
if (import.meta.env.DEV)
    Object.assign(window, { __hakimi: { game, input, render, action } });
