import './style.css';
import { Game } from './game';
import { Input } from './input';
import { Renderer } from './render';
import { Sound } from './audio';
import { W, H, resizeViewport, isCharacterId } from './config';
import type { CharacterId } from './config';
import { canUseCharacter } from './interaction';
const canvas = document.querySelector('canvas')!;
const context = canvas.getContext('2d')!;
let savedCharacter: CharacterId = 'hakimi';
try {
    const stored = localStorage.getItem('hakimi.character');
    const saved = stored === 'hite-cat' ? 'dai-cat' : stored;
    if (isCharacterId(saved)) savedCharacter = saved;
    if (stored === 'hite-cat') localStorage.setItem('hakimi.character', savedCharacter);
} catch { }
const game = new Game(savedCharacter), input = new Input(), sound = new Sound(), render = new Renderer(context);
render.laughLevel = (id, delay) => sound.laughLevel(id, delay);
let best = 0;
try {
    best = Number(localStorage.getItem('hakimi.best')) || 0;
    const musicVolume = localStorage.getItem('hakimi.musicVolume');
    if (musicVolume !== null) sound.music.setVolume(Number(musicVolume));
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
game.onEffect = (kind, x, y, skill) => {
    render.effect(kind, x, y, skill);
    if (skill) sound.skill(skill);
};
game.onSound = (kind, enemyId, amount) => sound.play(kind, enemyId, amount);
game.onModeChange = mode => {
    if (mode === 'over' || mode === 'ready') sound.stopGameplay();
    else sound.setGameplayPaused(mode !== 'playing');
};
let detailsReturnMode: 'settings' | 'playing' = 'playing';
function openDetails() {
    if (game.mode !== 'playing' && game.mode !== 'paused') return;
    detailsReturnMode = 'playing';
    game.mode = 'details';
    render.resetDetails();
}
let busy = false;
let deathSubmitted = false;
let rankReturnMode: 'ready' | 'playing' | 'paused' = 'ready';
let settingsReturnMode: 'ready' | 'playing' | 'paused' = 'ready';
async function action(id: string) {
    if (busy)
        return;
    input.reset(game.mode === 'choice' && id.startsWith('pick:'));
    sound.unlock();
    sound.play(id.endsWith(':close') || id === 'resume' ? 'uiBack' : 'ui');
    if (id === 'leaderboard' && (game.mode === 'ready' || game.mode === 'playing' || game.mode === 'paused')) {
        rankReturnMode = game.mode;
        if (game.mode !== 'ready') render.leaderboard.record(game.kills);
        game.mode = 'leaderboard'; input.keys.clear(); render.resetRank();
        void render.leaderboard.refresh(true); return;
    }
    if (id === 'leaderboard:retry' && game.mode === 'leaderboard') { void render.leaderboard.refresh(true); return; }
    if (id === 'leaderboard:close' && game.mode === 'leaderboard') {
        if (rankDrag && canvas.hasPointerCapture(rankDrag.id)) canvas.releasePointerCapture(rankDrag.id);
        rankDrag = undefined; input.keys.clear(); input.reset();
        game.mode = rankReturnMode === 'playing' && (document.hidden || !document.hasFocus()) ? 'paused' : rankReturnMode;
        return;
    }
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
        input.reset(); render.hover = render.pressed = '';
        game.mode = detailsReturnMode;
        if (game.mode === 'playing') game.checkLevel();
        return;
    }
    if (id === 'settings:close' && game.mode === 'settings') {
        volumeDrag = undefined; game.mode = settingsReturnMode; input.keys.clear(); input.reset(); return;
    }
    if (id === 'characters') { game.openCharacters(); input.keys.clear(); void render.interaction.refresh(); return; }
    if (id === 'interaction:author') { render.interaction.navigate('space'); return; }
    if (id === 'interaction:video') { render.interaction.navigate('video'); return; }
    if (id === 'interaction:retry') { void render.interaction.refresh(); return; }
    let requestedCharacter = savedCharacter;
    if (id.startsWith('character:') && game.mode === 'characters') {
        const selected = id.slice('character:'.length);
        if (!isCharacterId(selected)) return;
        if (!canUseCharacter(selected, render.interaction.access)) {
            render.interaction.navigate(selected === 'dai-cat' ? 'space' : 'video');
            return;
        }
        requestedCharacter = selected;
        id = 'start';
    }
    if (id === 'characters:cancel' && game.mode === 'characters') {
        game.closeCharacters(); input.keys.clear(); input.reset();
        return;
    }
    if (id === 'start') {
        busy = true;
        sound.unlock();
        input.keys.clear(); input.reset();
        if (game.mode === 'playing') game.mode = 'paused';
        try {
            const access = await render.interaction.settledAccess();
            savedCharacter = canUseCharacter(requestedCharacter, access) ? requestedCharacter : 'hakimi';
            try { localStorage.setItem('hakimi.character', savedCharacter); } catch { }
            game.start(savedCharacter, access);
            deathSubmitted = false;
            if (document.hidden || !document.hasFocus()) game.mode = 'paused';
        } finally { busy = false; }
        return;
    }
    if (id === 'chest') { game.advanceChest(); if (game.mode === 'playing') input.reset(); }
    if (id === 'details') openDetails();
    if (id === 'resume' && (game.mode === 'paused' || game.mode === 'evolution')) {
        if (detailsDrag) {
            const pointerId = detailsDrag.id;
            detailsDrag = undefined;
            if (canvas.hasPointerCapture(pointerId)) canvas.releasePointerCapture(pointerId);
        }
        input.keys.clear();
        input.reset();
        game.mode = 'playing';
        game.checkLevel();
    }
    if (id.startsWith('pick:')) {
        game.upgrade(Number(id.split(':')[1]));
        input.reset(true);
    }
}
function point(e: { clientX: number; clientY: number }) { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; }
let volumeDrag: { id: number; kind: 'effects' | 'music' } | undefined;
const movementPointers = new Set<number>();
function setVolumeAt(x: number, kind = render.selectedVolume) {
    const track = render.volumeTracks.find(track => track.kind === kind)!;
    sound.unlock(); render.selectedVolume = kind;
    if (kind === 'music') sound.music.setVolume((x - track.x) / track.w);
    else sound.setVolume((x - track.x) / track.w);
    render.volume = sound.volume; render.musicVolume = sound.music.volume;
    try { localStorage.setItem(kind === 'music' ? 'hakimi.musicVolume' : 'hakimi.volume', String(kind === 'music' ? sound.music.volume : sound.volume)); } catch { }
}

let rankDrag: { id: number; lastY: number } | undefined;
let detailsDrag: { id: number; lastY: number } | undefined;
const buttonAt = (p: { x: number; y: number }) => render.buttons.find(b => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
canvas.addEventListener('pointermove', e => {
    const p = point(e);
    if (rankDrag?.id === e.pointerId && game.mode === 'leaderboard') { render.scrollRank(rankDrag.lastY - p.y); rankDrag.lastY = p.y; return; }
    if (input.joystick?.id === e.pointerId) { input.move(e.pointerId, p.x, p.y); return; }
    if (volumeDrag?.id === e.pointerId && game.mode === 'settings') { setVolumeAt(p.x, volumeDrag.kind); return; }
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
    if (detailsDrag || rankDrag) return;
    if (game.mode === 'leaderboard' && render.rankContains(p.x, p.y) && !buttonAt(p)) {
        rankDrag = { id: e.pointerId, lastY: p.y }; canvas.setPointerCapture(e.pointerId); render.pressed = ''; return;
    }
    const track = render.volumeTracks.find(t => p.x >= t.x - 16 && p.x <= t.x + t.w + 16 && p.y >= t.y && p.y <= t.y + t.h);
    if (!volumeDrag && track && game.mode === 'settings' && p.x >= track.x - 16 && p.x <= track.x + track.w + 16 && p.y >= track.y && p.y <= track.y + track.h) {
        volumeDrag = { id: e.pointerId, kind: track.kind }; canvas.setPointerCapture(e.pointerId); render.pressed = ''; setVolumeAt(p.x, track.kind); return;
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
    if (rankDrag?.id === e.pointerId) rankDrag = undefined;
    movementPointers.delete(e.pointerId);
    input.end(e.pointerId);
    if (volumeDrag?.id === e.pointerId) volumeDrag = undefined;
    if (detailsDrag?.id === e.pointerId) detailsDrag = undefined;
    render.pressed = '';
};
window.addEventListener('pointerup', cancelPointer);
canvas.addEventListener('pointercancel', cancelPointer);
canvas.addEventListener('lostpointercapture', cancelPointer);
canvas.addEventListener('pointerup', e => {
    if (rankDrag?.id === e.pointerId) { rankDrag = undefined; if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId); render.pressed = ''; return; }
    if (movementPointers.delete(e.pointerId)) {
        input.end(e.pointerId);
        if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
        render.pressed = ''; return;
    }
    if (volumeDrag?.id === e.pointerId) {
        setVolumeAt(point(e).x, volumeDrag.kind); volumeDrag = undefined;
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
    if (b && ((game.mode !== 'details' && game.mode !== 'leaderboard') || pressed === b.action)) void action(b.action);
});
canvas.addEventListener('wheel', e => {
    if (game.mode === 'leaderboard') {
        e.preventDefault(); const p = point(e);
        const scale = e.deltaMode === 1 ? 20 : e.deltaMode === 2 ? render.rankViewport.h : H / canvas.getBoundingClientRect().height;
        if (render.rankContains(p.x, p.y)) render.scrollRank(e.deltaY * scale);
        return;
    }
    if (game.mode !== 'details') return;
    e.preventDefault();
    const p = point(e);
    if (!render.detailsContains(p.x, p.y)) return;
    const scale = e.deltaMode === 1 ? 20 : e.deltaMode === 2 ? render.detailsViewport.h : H / canvas.getBoundingClientRect().height;
    render.scrollDetails(e.deltaY * scale);
}, { passive: false });
window.addEventListener('keydown', e => {
    if (game.mode === 'leaderboard') {
        input.keys.clear();
        const delta = e.key === 'ArrowDown' ? 36 : e.key === 'ArrowUp' ? -36 : e.key === 'PageDown' ? 280 : e.key === 'PageUp' ? -280 : e.key === 'Home' ? -Infinity : e.key === 'End' ? Infinity : undefined;
        if (delta !== undefined) { e.preventDefault(); render.scrollRank(delta); }
        if (e.key === 'Escape') { e.preventDefault(); void action('leaderboard:close'); }
        return;
    }
    if (game.mode === 'settings') {
        input.keys.clear();
        if (e.key === 'Escape') { e.preventDefault(); void action('settings:close'); }
        if (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'Tab') {
            e.preventDefault(); render.selectedVolume = render.selectedVolume === 'effects' ? 'music' : 'effects';
        }
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            e.preventDefault(); const track = render.volumeTracks.find(t => t.kind === render.selectedVolume)!;
            const value = render.selectedVolume === 'music' ? sound.music.volume : sound.volume;
            setVolumeAt(track.x + track.w * (value + (e.key === 'ArrowRight' ? .05 : -.05)));
        }
        return;
    }
    if (game.mode === 'characters') {
        input.keys.clear();
        if (e.key === 'Escape') { e.preventDefault(); void action('characters:cancel'); }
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
sound.music.setPaused(document.hidden);
document.addEventListener('visibilitychange', () => {
    sound.music.setPaused(document.hidden);
    if (document.hidden) input.reset();
    if (document.hidden && game.mode === 'playing') game.mode = 'paused';
    if (!document.hidden) void render.interaction.refresh(true);
});
window.addEventListener('focus', () => { if (!document.hidden) void render.interaction.refresh(); });
window.addEventListener('blur', () => { if (game.mode === 'playing')
    game.mode = 'paused'; });
let previous = performance.now(), accumulator = 0;
function frame(now: number) { const elapsed = Math.min(.1, (now - previous) / 1000); previous = now; accumulator += elapsed; while (accumulator >= 1 / 60) {
    if (game.mode !== 'playing') input.reset(game.mode === 'choice');
    game.tick(1 / 60, input.read(1 / 60));
    if (game.mode !== 'playing') input.reset(game.mode === 'choice');
    accumulator -= 1 / 60;
} if (game.mode === 'over' && !deathSubmitted) {
    deathSubmitted = true;
    render.leaderboard.record(game.kills); void render.leaderboard.submit();
} if (game.mode === 'over' && game.time > best) {
    best = game.time;
    render.best = best;
    try {
        localStorage.setItem('hakimi.best', String(best));
    }
    catch { }
} render.musicVolume = sound.music.volume; render.volume = sound.volume; render.muted = sound.muted; render.draw(game, elapsed); if (game.mode === 'playing') render.drawJoystick(input.joystick); requestAnimationFrame(frame); }
requestAnimationFrame(frame);
// Readable development hook for deterministic browser verification; omitted in production.
if (import.meta.env.DEV)
    Object.assign(window, { __hakimi: { game, input, render, action } });
