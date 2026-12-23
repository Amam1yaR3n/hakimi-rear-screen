import type { CharacterId } from './config';
const names = ['hakimi', 'maodie', 'dagoujiao', 'maodie-hiss', 'hakimi-arched-hiss', 'banana-cat', 'banana-cat-arched-hiss', 'dai-cat', 'dai-cat-arched-hiss', 'naiwa', 'naiwa-laugh', 'niulai', 'niulai-charge', 'kangaroo', 'kangaroo-windup', 'salary-cat', 'salary-cat-arched-hiss'] as const;
type Sprite = { normal: HTMLCanvasElement; flash: HTMLCanvasElement };
const sprites: (Sprite | undefined)[] = [];
// PNG artwork is rendered through Canvas 2D, including elites and attack poses.
// Shared across renderers. Opaque drafts keep the procedural character visible
// until the artist replaces the same PNG with a transparent cutout.
export const characterSpritesReady = Promise.all(names.map(async (name, type) => {
    try {
        const image = new Image();
        image.src = `${import.meta.env.BASE_URL}assets/characters/${name === 'salary-cat' ? 'salary-cat-animation' : name}.png`;
        await image.decode();
        const source = document.createElement('canvas');
        // Static salary-cat fallback uses the first cell of the supplied atlas.
        source.width = name === 'salary-cat' ? image.naturalWidth / 4 : image.naturalWidth; source.height = image.naturalHeight;
        const context = source.getContext('2d', { willReadFrequently: true })!;
        context.drawImage(image, 0, 0);
        const { data } = context.getImageData(0, 0, source.width, source.height);
        let left = source.width, top = source.height, right = -1, bottom = -1, transparent = 0;
        for (let y = 0; y < source.height; y++) for (let x = 0; x < source.width; x++) {
            const alpha = data[(y * source.width + x) * 4 + 3];
            if (alpha < 16) transparent++;
            if (alpha > 16) { left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y); }
        }
        if (transparent < source.width * source.height * .01 || right < left) return false;
        const width = right - left + 1, height = bottom - top + 1;
        const normal = document.createElement('canvas');
        normal.width = normal.height = 256;
        const c = normal.getContext('2d')!;
        const ratio = 240 / Math.max(width, height), w = width * ratio, h = height * ratio;
        c.drawImage(source, left, top, width, height, (256 - w) / 2, 248 - h, w, h);
        const flash = document.createElement('canvas');
        flash.width = flash.height = 256;
        const f = flash.getContext('2d')!;
        f.drawImage(normal, 0, 0);
        f.globalCompositeOperation = 'source-atop';
        f.fillStyle = '#fff6cdbb'; f.fillRect(0, 0, 256, 256);
        sprites[type] = { normal, flash };
        return true;
    } catch {
        return false;
    }
}));

export function characterSprite(type: number, flash: boolean, hissing = false) {
    const sprite = type === 13 && hissing ? sprites[14] ?? sprites[type] : type === 11 && hissing ? sprites[12] ?? sprites[type] : type === 9 && hissing ? sprites[10] ?? sprites[type] : type === 1 && hissing ? sprites[3] ?? sprites[type] : sprites[type];
    return flash ? sprite?.flash : sprite?.normal;
}

export function spinosaurusSprite(flash: boolean, characterId: CharacterId = 'hakimi') {
    const sprite = sprites[characterId === 'salary-cat' ? 16 : characterId === 'dai-cat' ? 8 : characterId === 'banana-cat' ? 6 : 4];
    return flash ? sprite?.flash : sprite?.normal;
}

// Standard atlases are 3 × 2: idle, blink, then four walking poses.
// Salary cat uses four supplied poses in one row, normalized to the same visible size and foot baseline.
// Reject opaque drafts rather than painting their backgrounds into the game.
const animationSpecs: { id: CharacterId; name: string; columns: number; rows: number }[] = [
    { id: 'hakimi', name: 'hakimi-animation', columns: 3, rows: 2 },
    { id: 'banana-cat', name: 'banana-cat-animation', columns: 3, rows: 2 },
    { id: 'dai-cat', name: 'dai-cat-animation', columns: 3, rows: 2 },
    { id: 'salary-cat', name: 'salary-cat-animation', columns: 4, rows: 1 },
];
const animations = new Map<CharacterId, Sprite[]>();
export const characterAnimationsReady = Promise.all(animationSpecs.map(async ({ id, name, columns, rows }) => {
    try {
        const image = new Image();
        image.src = `${import.meta.env.BASE_URL}assets/characters/${name}.png`;
        await image.decode();
        const source = document.createElement('canvas');
        source.width = image.naturalWidth; source.height = image.naturalHeight;
        const context = source.getContext('2d', { willReadFrequently: true })!;
        context.drawImage(image, 0, 0);
        const cw = source.width / columns, ch = source.height / rows;
        const bounds: { x: number; y: number; w: number; h: number }[] = [];
        for (let frame = 0; frame < columns * rows; frame++) {
            const sx = Math.round((frame % columns) * cw), sy = Math.round(Math.floor(frame / columns) * ch);
            const w = Math.floor(cw), h = Math.floor(ch), data = context.getImageData(sx, sy, w, h).data;
            let left = w, top = h, right = -1, bottom = -1, transparent = 0;
            for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
                const alpha = data[(y * w + x) * 4 + 3];
                if (alpha < 16) transparent++;
                if (alpha > 16) { left = Math.min(left, x); top = Math.min(top, y); right = Math.max(right, x); bottom = Math.max(bottom, y); }
            }
            if (transparent < w * h * .15 || right < left) return false;
            bounds.push({ x: sx + left, y: sy + top, w: right - left + 1, h: bottom - top + 1 });
        }
        // One common scale prevents pumping between animation frames; feet share a baseline.
        const ratio = 240 / Math.max(...bounds.flatMap(b => [b.w, b.h]));
        const frames = bounds.map(b => {
            const normal = document.createElement('canvas'); normal.width = normal.height = 256;
            normal.getContext('2d')!.drawImage(source, b.x, b.y, b.w, b.h, (256 - b.w * ratio) / 2, 248 - b.h * ratio, b.w * ratio, b.h * ratio);
            const flash = document.createElement('canvas'); flash.width = flash.height = 256;
            const c = flash.getContext('2d')!; c.drawImage(normal, 0, 0); c.globalCompositeOperation = 'source-atop';
            c.fillStyle = '#fff6cdbb'; c.fillRect(0, 0, 256, 256);
            return { normal, flash };
        });
        animations.set(id, frames);
        return true;
    } catch { return false; }
}));

export function playerAnimationSprite(characterId: CharacterId, time: number, phase: number, motion: number, flash: boolean) {
    const frames = animations.get(characterId);
    if (!frames) return undefined;
    // Atlas indices 2/4 are the two raised-paw poses; omit the passing poses.
    // Each pose lasts one movement phase: a full cycle takes twice as long as before.
    // Salary cat loops all four poses at equal intervals on the game clock.
    // Movement and skill casts must not restart it; pausing freezes the same clock.
    const frame = characterId === 'salary-cat'
        ? Math.floor(time / .14) % frames.length
        : motion > .12 ? (Math.floor(phase) % 2 === 0 ? 2 : 4) : time % 4.2 > 4.02 ? 1 : 0;
    return flash ? frames[frame].flash : frames[frame].normal;
}
