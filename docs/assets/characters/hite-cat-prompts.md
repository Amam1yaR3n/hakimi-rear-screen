# 希特猫素材

使用内置 `image_gen`，每种形态各生成一次。两张原始输出均带真实透明通道，原样复制到本目录；没有抠图、重试或后处理。

- 普通形态：`hite-cat.png`，以 `hakimi.png` 为编辑基础。
- 棘背龙形态：`hite-cat-arched-hiss.png`，以 `hakimi-arched-hiss.png` 为编辑基础；玩家变身与地面形态拾取物共用。
- 两次生成的面部参考均为用户提供的 `/Users/huxiaoyu/Desktop/download.png`。
- 新角色沿用原主角身体与动作，使用白毛、黑色偏分、小胡子、橄榄色眼睛；现有角色素材不变。
- 不透明或加载失败时，由 Canvas 专属外观回退继续显示。

## 普通形态完整提示词

Use case: precise-object-edit. Create one transparent PNG game character sprite. Image 1 is the edit target: preserve its full body silhouette, tiny feet, pose, proportions, bold clean outline and cute flat-color game art. Image 2 is the face reference: change the cat to warm white fur, asymmetric black side-parted hair/fur swept across the forehead and one ear, sleepy olive eyes, pink nose, and small black moustache matching reference. Keep the whole body visible, centered, no cropping, no text, no accessories. Isolated on a genuinely transparent alpha background, not a solid background and not a checkerboard. This is a fictional comic cat character.

## 棘背龙形态完整提示词

Use case: precise-object-edit. Create one transparent PNG full-body game sprite. Image 1 is the edit target: preserve exactly its arched-back hissing pose, raised bushy tail, braced four paws, body proportions, bold charcoal outline and flat clean cartoon style. Image 2 is the face and fur identity reference: replace tabby coat with warm white fur, asymmetric black side-parted hair/fur swept across forehead into one ear, olive eyes and small black moustache under pink nose. Keep hissing open mouth, fangs and fierce eyebrows from image 1; moustache remains clearly visible above open mouth. No tabby stripes. Whole cat centered with tail, ears and paws in frame. No clothing, text, logos or additional objects. Genuinely transparent alpha background, no painted checkerboard or solid backdrop. Output PNG.

## 原始生成文件

- `/Users/huxiaoyu/.codex/generated_images/01a0c1d8-6c36-7f03-a820-33167c3fe495/exec-03eba5ad-0ca0-499b-b92d-cea98e63123f.png`
- `/Users/huxiaoyu/.codex/generated_images/01a0c1d8-6c36-7f03-a820-33167c3fe495/exec-3a01bf44-8504-44e0-a28b-a41e2a21b568.png`
