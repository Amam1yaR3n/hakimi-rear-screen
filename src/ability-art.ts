import { ID, ITEMS } from './config';

// Vite emits hashed URLs for ordinary builds and embeds these in single-HTML builds.
const urls = import.meta.glob<string>('./assets/ability-icons/*.png', {
    eager: true, query: '?url', import: 'default',
});
const names = new Map<number, string>(Object.entries(ID).map(([name, id]) => [id, name]));
const artwork = new Map<string, HTMLCanvasElement>();

// Decode only a few full-resolution originals at once; retain small drawing caches.
const pending = Object.entries(urls);
async function loadArtwork() {
    for (let entry = pending.shift(); entry; entry = pending.shift()) {
        const [path, url] = entry;
        const name = path.slice(path.lastIndexOf('/') + 1, -4);
        try {
            const image = new Image();
            image.src = url;
            await image.decode();
            const cached = document.createElement('canvas');
            cached.width = cached.height = 256;
            const c = cached.getContext('2d');
            if (!c) continue;
            c.imageSmoothingEnabled = true;
            c.imageSmoothingQuality = 'high';
            const scale = 256 / Math.max(image.naturalWidth, image.naturalHeight);
            const w = image.naturalWidth * scale, h = image.naturalHeight * scale;
            c.drawImage(image, (256 - w) / 2, (256 - h) / 2, w, h);
            artwork.set(name, cached);
        } catch {
            // Keep the previous icon available if an asset cannot be loaded.
        }
    }
}
export const abilityArtworkReady = Promise.all([loadArtwork(), loadArtwork(), loadArtwork()]);

export function abilityArtwork(id: number, evolved: boolean) {
    const name = names.get(id);
    if (!name) return undefined;
    // Keep the original evolved icon until its dedicated generated art is ready.
    return artwork.get(evolved && ITEMS[id]?.evo ? `${name}-evolved` : name);
}
