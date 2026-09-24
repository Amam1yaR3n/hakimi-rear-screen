# 月薪猫棘背龙形态

- 素材：`public/assets/characters/salary-cat-arched-hiss.png`
- 生成方式：内置 imagegen，参考月薪猫原动画及香蕉猫、呆猫的棘背龙形态。
- 接入：月薪猫变身和棘背龙道具图使用独立素材，沿用 Canvas 的归一化、移动和受击闪光绘制。

## 眼部对称修正提示词（当前实装，内置 imagegen）

Use case: precise-object-edit. Edit the attached transparent salary-cat game sprite to correct ONLY the asymmetrical eyes.
The two blue tear/eye marks currently have different lengths, angles and heights. Redraw the pair as a strictly symmetrical matching pair about the face centerline above the mouth: same blue color, identical width, identical medium-long length, same top and bottom heights, both vertical with rounded ends. Redraw the two dark brown angry closed-eye/brow strokes directly above them as equal-length mirror images with equal thickness and equal opposite slopes, at the same height. Position the pair evenly on either side of the mouth center. Face looks forward; do not use perspective to make either eye smaller or shorter. Keep the simple salary-cat crying-eye design, no pupils or additional eyes.
Preserve the rest of the sprite: brown and white fur, clean white cheeks with NO hand or hook, single hissing mouth with fangs, arched bristling back, raised tail, four grounded paws, pose and outlines. Output single full-body PNG with genuine transparent alpha background. No checkerboard, ground, shadow, text or watermark.

## 手部误识别修正提示词

修正原图中被误识别成脸部结构的贴脸手部，移除右脸颊弯钩，保留四脚着地姿态。

Use case: precise-object-edit.
Asset: transparent PNG salary-cat arched-back hissing game sprite.
Image 1 is the EDIT TARGET. Image 2 is identity reference only.
Correct the anatomical error in image 1: the dark brown C-shaped/hook-shaped line on the viewer-right cheek below the blue tear is actually a mistaken interpretation of the raised HAND in the original atlas. REMOVE that entire hook/hand-shaped facial feature and its white protrusion. Reconstruct that area as plain clean white cheek fur flowing naturally into the jaw and chest. No hand touching the face, no curled cheek mark, no extra mouth, no spiral, no muzzle curl. There must be exactly four grounded paws, already present in image 1; no extra limbs or hands.
Preserve everything else: taupe/brown and white fur, two long blue tear streaks, angry brows, single open central hissing mouth and two fangs, cat ears, high bristling arched back, raised fluffy tail, four paws, dark brown outline, original pose, framing, proportions and palette. The face should have just brows, blue tears and one central mouth, with clean white cheeks.
Output one full-body sprite on GENUINE TRANSPARENT background with alpha channel in PNG; no background, checkerboard, floor, shadow, text, or watermark.

## 首次生成提示词

Use case: stylized-concept.
Asset type: single transparent PNG sprite for a Canvas 2D cat game, salary cat arched-hiss transformation (called 棘背龙形态 in this game).
Input images: Image 1 is the identity reference, a four-frame atlas of salary cat; use its brown/taupe fur cap and ears, white muzzle and chest/belly, distinctive long blue tear streaks, simple dark brown cartoon outline. Images 2 and 3 are pose/style references for the other cats' transformation only.
Primary request: Create ONE full-body salary cat in an arched-back, bristling-fur hissing pose, on four paws, body facing right with face three-quarter toward viewer. Raised curved tail to the left, prominent high arched back with jagged raised fur like image 2; white paws and belly, taupe/brown head and back matching image 1. Keep the funny distressed tearful salary-cat identity, blue vertical tear marks and an open hissing mouth with two small fangs. Do not copy the banana hat or blue costume from other cats. This is a CAT arching its back, not a literal dinosaur.
Style: clean cute flat cartoon game sprite, strong dark brown outlines, large readable shapes, minimal shading, cohesive with supplied reference cats.
Composition: single centered character, entire ears, tail and paws visible with ample transparent margin, square canvas 1024x1024.
Background: genuine fully transparent alpha channel PNG, no background paint, no checkerboard, no ground, no cast shadow, no text or watermark, no additional characters, no sprite sheet.
