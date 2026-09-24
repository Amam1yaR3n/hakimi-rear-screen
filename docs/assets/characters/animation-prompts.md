# 猫咪动作图集

使用内置 image_gen，以各猫现有普通形态 PNG 为参考生成；原文件保留，不替换旧立绘。

三张图均为 1536 × 1024、3 列 × 2 行。由左至右、由上至下：待机、眨眼、迈步 1、迈步 2、迈步 3、迈步 4。加载时按六格分帧，以统一比例和脚底基线归一化，并预缓存受击版本。

首轮产出的三张图均带不透明背景，需要用户抠图。没有为透明背景重新生成，也没有自动抠图。香蕉猫、希特猫曾遇到没有图片产出的网络错误，仅重试了失败的请求。

请保持图集尺寸、格子位置与文件名不变，仅去除背景和光晕后另存透明 PNG，替换本目录的 `hakimi-animation.png`、`banana-cat-animation.png`、`hite-cat-animation.png`。抠图前加载器会拒绝不透明图集，继续使用原有透明立绘及新的程序动效；替换后刷新即可启用逐帧动画。单文件版本需由用户重新打包。

## 生成提示词

Use case: identity-preserve. Edit target/reference: attached existing game cat. Create ONE production animation sprite atlas PNG with genuinely transparent alpha background, no checkerboard, no backdrop, no shadow, no text, no labels, no grid lines. EXACT 3 columns by 2 rows, six equal square cells, 1536 by 1024 overall if possible. Each cell contains exactly one full-body cat, front-facing, same scale, same center x within cell, same baseline at 90% cell height, fit entire body within 80% cell height. Preserve the reference's recognizable face, color markings, clothing, silhouette and plump proportions. Flat solid color cartoon with clean dark outlines. Frame order left-to-right top-to-bottom: 0 neutral idle eyes open, 1 idle blink both eyes gently closed; 2 walking left paw forward right paw back, 3 walking passing pose left paw returning; 4 walking right paw forward left paw back, 5 walking passing pose right paw returning. Legs must visibly alternate short steps; body/head identity and sizes remain identical, do not simply translate same drawing. Keep body front facing and facial mood unchanged. All six poses isolated by ample transparent gutters. Transparent PNG output is essential.

每次调用追加对应角色名：`Character: hakimi.`、`Character: banana-cat.` 或 `Character: hite-cat.`，参考图分别为本目录同名普通形态 PNG。

## 原始输出

- 哈基米：`/Users/huxiaoyu/.codex/generated_images/01a0c842-c127-7440-8ef4-6863c65e3330/exec-44336e3e-3d96-4d94-b118-9aa6c701520c.png`
- 香蕉猫：`/Users/huxiaoyu/.codex/generated_images/01a0c842-c127-7440-8ef4-6863c65e3330/exec-ed272384-820f-46d0-8b5c-86ad1082b725.png`
- 希特猫：`/Users/huxiaoyu/.codex/generated_images/01a0c842-c127-7440-8ef4-6863c65e3330/exec-9e98c2d2-c9ba-4618-a721-cadde4061972.png`
