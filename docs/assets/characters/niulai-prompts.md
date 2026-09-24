# 牛来素材生成

使用内置 image_gen，分别生成常态与冲刺态，两张均为带 alpha 的 PNG。原始输出保留于 Codex generated_images；项目副本为 niulai.png 与 niulai-charge.png。未重试透明背景、未自动抠图。

## 常态提示词

Use case: stylized-concept. Create ONE isolated full-body game sprite of 牛来, a chubby upright orange-brown cartoon bull, strictly front-facing, based on the supplied bull identity reference: huge cream muzzle, broad cheeky mouth, thick slanted eyebrows, short cream horns, large sideways ears, round pear-shaped torso, short arms and short legs. Normal standing pose. Match the supplied game cat STYLE reference with dark charcoal outlines, but simplify into completely uniform flat solid color regions, no gradients, shading, highlights except tiny eye dots, texture or 3D. Muted orange brown and cream palette. Square composition, entire body horns and feet in frame with breathing room, readable at 60px. Genuinely transparent alpha background PNG, no white or painted checkerboard, no ground shadow, text, scenery or additional characters. Image 1 is bull identity only; image 2 is game style only.

## 冲刺态提示词

Edit target: the attached normal bull sprite. Create its CHARGING attack pose as ONE isolated full-body square transparent PNG sprite. Preserve same front-facing orange-brown chubby upright bull identity, huge cream muzzle, small cream horns, ears, eyebrows, short limbs and dark outlines. Lower head and compress neck, angry eyebrows, lean torso forward toward viewer, legs braced in a running stomp pose. Keep face front-facing; do not turn to profile. Simplify colors to uniform flat fills, no texture, gradients or volume shading. Full body horns feet inside canvas. Genuinely transparent alpha background, no ground shadow, dust, scenery, text or checkerboard. Match normal sprite proportions and palette.

