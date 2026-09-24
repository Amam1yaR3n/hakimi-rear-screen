import { W, H } from './config';

// Keep the original centered 904 × 572 mapping for cameras, rings and UI.
// Only the visible world grows into what used to be CSS letterbox margins.
export const screenView = { left: 0, top: 0, right: W, bottom: H, width: W, height: H, scale: 1, offsetX: 0, offsetY: 0 };
export function resizeScreen(width: number, height: number) {
    const scale = Math.min(width / W, height / H);
    const offsetX = (width - W * scale) / 2, offsetY = (height - H * scale) / 2;
    const left = -offsetX / scale, top = -offsetY / scale;
    Object.assign(screenView, { left, top, right: left + width / scale, bottom: top + height / scale,
        width: width / scale, height: height / scale, scale, offsetX, offsetY });
}
