import { W, H } from './config';

// Measured from the supplied 4200 × 7000 rear-screen image, in native pixels.
// Display bounds are half-open: [1008, 899, 3191, 2241] (white display, no bezel).
// The 579 px camera diameter includes the physical dark disk, not the HUD rings.
// Scale each axis independently to preserve the photo's normalized placement
// in the existing 904 × 572 canvas without moving the rest of the game UI.
const display = { x: 1008, y: 899, width: 2183, height: 1342 };
const cameraRadius = 579 / 2;

export const cameraCutouts = [1235.5, 1904.5].map(y => ({
    x: (1341.5 - display.x) / display.width * W,
    y: (y - display.y) / display.height * H,
    rx: cameraRadius / display.width * W,
    ry: cameraRadius / display.height * H,
}));
export type CameraCutout = (typeof cameraCutouts)[number];

// Preserve the original ring's proportional thickness and gap around the disk.
export const cameraRingStyle = { cutoutRadius: 114.4, radius: 123.5, width: 14 };
