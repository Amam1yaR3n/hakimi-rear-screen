import rightUrl from './assets/vehicles/truck-right.png';
import upUrl from './assets/vehicles/truck-up.png';
import downUrl from './assets/vehicles/truck-down.png';

type Direction = 'right' | 'up' | 'down';
const sprites = new Map<Direction, HTMLCanvasElement>();
const sources: [Direction, string][] = [['right', rightUrl], ['up', upUrl], ['down', downUrl]];

// Preserve the PNG pixels; only transparent outer padding is excluded from layout.
export const truckArtworkReady = Promise.all(sources.map(async ([direction, url]) => {
    try {
        const image = new Image();
        image.src = url;
        await image.decode();
        const source = document.createElement('canvas');
        source.width = image.naturalWidth; source.height = image.naturalHeight;
        const context = source.getContext('2d', { willReadFrequently: true });
        if (!context) return;
        context.drawImage(image, 0, 0);
        const { data } = context.getImageData(0, 0, source.width, source.height);
        let left = source.width, top = source.height, right = -1, bottom = -1;
        for (let y = 0; y < source.height; y++) for (let x = 0; x < source.width; x++) {
            if (data[(y * source.width + x) * 4 + 3] === 0) continue;
            left = Math.min(left, x); right = Math.max(right, x);
            top = Math.min(top, y); bottom = Math.max(bottom, y);
        }
        if (right < left) return;
        const w = right - left + 1, h = bottom - top + 1;
        const ratio = Math.min(1, 512 / Math.max(w, h));
        const cached = document.createElement('canvas');
        cached.width = Math.max(1, Math.round(w * ratio));
        cached.height = Math.max(1, Math.round(h * ratio));
        const c = cached.getContext('2d');
        if (!c) return;
        c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
        c.drawImage(source, left, top, w, h, 0, 0, cached.width, cached.height);
        sprites.set(direction, cached);
    } catch {
        // Original unlabelled drawing remains available while loading or on failure.
    }
}));

export function drawTruckArtwork(c: CanvasRenderingContext2D, dx: number, dy: number) {
    const sprite = sprites.get(dx ? 'right' : dy > 0 ? 'down' : 'up');
    if (!sprite) return false;
    // Match the previous visual envelope, independently of the combat rectangle.
    const ratio = Math.min((dx ? 160 : 80) / sprite.width, (dx ? 92 : 168) / sprite.height);
    const w = sprite.width * ratio, h = sprite.height * ratio;
    c.save();
    if (dx < 0) c.scale(-1, 1);
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    c.drawImage(sprite, -w / 2, (dx ? 25 : 72) - h, w, h);
    c.restore();
    return true;
}
