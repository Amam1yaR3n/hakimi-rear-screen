# 角色素材说明

运行时素材位于 `public/assets/characters/`，本文保留制作历史；旧希特猫和废稿已清理。替换素材时请使用运行时目录，勿放入本说明目录。

# 角色素材

## 月薪猫（2026-09-24）

使用用户提供的 `salary-cat-animation.png` 替换旧抠图，保留四格横排透明PNG原文件。

- 动画和静态回退均读取新图集，静态回退取第一格，旧 `salary-cat.png` 已清理。
- 各帧按可见轮廓裁边，共用缩放比例、水平居中及脚底基线，与其他猫咪采用相同的游戏绘制尺寸，消除透明留白造成的体积偏小和阴影错位。
- 每帧210毫秒，完整循环0.84秒，速度为原来的两倍；待机和移动均循环，不镜像、不额外摇摆，暂停冻结。
- 未运行测试、构建或应用，效果由用户验收。

## 奶蛙精英

`naiwa.png` 为正脸常态，`naiwa-laugh.png` 为闭眼张嘴、双手抱腹的大笑姿态。使用内置 image_gen；大笑图按用户反馈修正为对称眼嘴，双脚使用与常态一致的深橄榄色，首版废稿已清理。完整提示词见 `naiwa-prompts.md`。沿用透明素材缓存、受击闪白及加载失败时的 Canvas 绘制回退。释放后切换大笑图并摇摆、挤压与抖动 1 秒，随后恢复常态追击。

精英从第一分钟起按耄耋、奶蛙、牛来、美团袋鼠循环生成。耄耋仅使用原有扇形哈气。奶蛙移速 120（叠加无尽速度倍率及现有减速），出生等待 4 秒，玩家进入 260 距离才蓄力；半径 300、预警 2.4 秒，释放时一次结算 1.5 倍基础怪物伤害。恢复追击时开始 5 秒冷却。生命、碰撞与宝箱规则沿用现有精英。

笑声位于 `../audio/naiwa-laugh.wav`，来自用户提供的《奶龙大笑.wav》，保留完整约 2.60 秒。音效跟随怪物，暂停续播、死亡停止，游戏结束或重开清理；服从总音量与静音。单文件打包嵌入两张角色图及 WAV。

本次未运行测试、构建或应用；游戏效果由用户验收。

棘背龙形态使用用户审核通过的 `hakimi-arched-hiss.png`，采用已确认的正式素材。玩家变身和形态拾取物共用此素材，以原比例绘制，支持移动起伏、倾斜及受击闪光；加载失败时保留程序绘制作为回退。生成提示词见 [弓背姿态提示词](hakimi-arched-hiss-prompt.txt)。

内置 image_gen 生成，并按用户反馈进一步扁平化。角色顺序：哈基米（玩家）、耄耋（精英）、大狗叫（普通敌人）。

已实装用户提供的抠图透明 PNG：`image (1).png` → `hakimi.png`，`image.png` → `maodie.png`，`image (2).png` → `dagoujiao.png`。后续替换本目录同名透明 PNG 并刷新即可，无需修改代码。透明留白会自动适配，素材会预缓存为 256×256 并生成受击闪白版本。没有透明背景或加载失败时仍显示原程序绘制角色。

## 最终风格调整提示词

Edit target: attached cartoon animal sprite. User requests one more step toward FLAT simple cartoon art. Preserve its identity, recognizable meme expression, silhouette, pose and proportions. Redraw interior with completely uniform SOLID fills, absolutely zero gradients, zero illumination, zero texture or volume rendering. Think simple hand-drawn Canvas game icon, bold charcoal outlines and large clean color regions. Remove ALL cheek/nose/body shading and highlights except a single tiny white eye dot. Simplify tabby markings to three forehead stripes and two cheek stripes per side. Dog fur should be one uniform tan fill, ears one flat slightly darker tan, no angular planes across face or legs; mouth one dark burgundy shape, tongue one muted pink shape, teeth cream. Cats cream muzzle/belly each a single uniform fill. Keep animal facial features and mood exactly recognizable. Do not add anything. One entire animal centered in square with breathing room, no text, no ground shadow. Genuinely transparent alpha background, no painted checkerboard or white rectangle; preserve transparency if present.

## 初始角色提示词

大狗叫最后一次单独调整的完整提示词见 `dagoujiao-prompt.txt`。当前三张素材均已完成抠图并带透明通道。历史大狗叫版本已清理。

Use case: stylized-concept. Asset type: single full-body 2D game character sprite for a Canvas survivor game. Input image 1 is animal identity reference; input image 2 is game art style reference only. Create ONE isolated character, square canvas, character centered occupying about 85% of canvas height with all ears and paws in frame. Genuinely transparent alpha background, no checkerboard painted in, no ground shadow, no scenery, no text. Match flat cartoon game art: bold smooth dark olive-charcoal outline (#202720), simple clean solid color shapes, minimal cel shading, muted warm earthy palette, no gradients, no realistic fur texture, no 3D. Keep face unmistakably recognizable from animal photo, readable at 50-70 px.

### hakimi

Subject: 哈基米 gray-olive tabby and white cat. Preserve its distinctive nearly spherical pear-shaped plump body, very wide cheeks, small triangular upright ears, widely spaced huge almost-black oval eyes with tiny highlights (not anime sparkles), gray tabby forehead stripes, white broad muzzle and large white belly, tiny gray-pink triangular nose, tiny gently curved mouth and two very short white paws. Face looks innocent blank and slightly pleading exactly as reference. Frontal view, squat full body with head blending into body.

### maodie

Subject: 耄耋 orange tabby meme cat. Preserve distinctive broad round slightly flattened face, ears pressed sideways and down (airplane ears), big dark pupils inside muted olive-gold eyes, serious bewildered mildly aggrieved expression, slanted upper eyelids, warm ginger forehead stripes and cheek stripes, pink-brown triangular nose, cream muzzle, small downturned closed mouth, thin cream whiskers. This is NOT a smiling generic kitten. Frontal view; large head dominates compact squat ginger body, two small paws visible. Use reference face proportions.

### dagoujiao

Subject: 大狗叫 tan golden-labrador-like barking meme dog. Preserve huge vertically wide-open dark burgundy mouth, cream sharp visible upper and lower teeth, dark pink tongue deep in mouth, huge rounded black nose above the mouth, small dark narrowed eyes, short drooping ears at sides, golden tan fur. Comically furious loud bark matching reference, not cute happy panting. Frontal slightly above view with head and open jaw dominant, squat body receding behind it and two front legs braced apart to either side, full paws in frame. Compact sprite silhouette, no gore.

## 香蕉猫

新增 `banana-cat.png`（常态）与 `banana-cat-arched-hiss.png`（弓背哈气）。使用内置 image_gen，以现有哈基米为编辑基础，保留脸型和表情，添加香蕉头套并改为橘白花色。完整提示词见 `banana-cat-prompts.md`。

弓背素材供香蕉猫的棘背龙变身与地面形态道具共用。两张素材沿用透明像素检测、256×256 缓存和受击闪白；不透明或加载失败时，回退为带香蕉头套的橘白 Canvas 猫。透明生成失败不重新生成或自动抠图，由用户处理后替换同名 PNG。

## 呆猫（替代希特猫，2026-09-24）

内置 image_gen 最新输出已接入 `dai-cat.png`、`dai-cat-arched-hiss.png`、`dai-cat-animation.png`。蓝色为尖耳连体衣，下摆露出奶白下半身，四肢均为小圆球；无鼻子，脸中央为略深的圆形区域。常态正面站立、双手自然在两侧，弓背采用四足哈气动作。

六格图集仍带背景，需用户抠图，保留原尺寸及 3×2 布局后覆盖 `dai-cat-animation.png`。未为透明背景重试或自动抠图；加载器拒绝不透明图集时显示常态立绘。图集顺序为待机、眨眼、抬左脚、过渡、抬右脚、过渡，移动使用索引 2/4。所有素材不可用时有对应 Canvas 回退。

普通加载和单文件资源清单均已接入。旧 `hite-cat` 选择迁移到 `dai-cat`，角色位置、初始武器和关注作者权限不变。手里剑与天堂手里剑共用四片弯刃、圆孔 Canvas 轮廓，玩法数值不变。被否定的旧稿已清理。

最新提示词及来源见 [dai-cat-prompts.md](dai-cat-prompts.md)。未运行测试、构建、应用或截图验证，由用户验收。

## 牛来精英

`niulai.png` 为正脸站立胖牛，`niulai-charge.png` 为低头怒眉、身体前倾的正脸冲刺态。使用内置 image_gen 生成，提示词见 `niulai-prompts.md`；两张 PNG 带 alpha 通道，保留原始生成结果，未自动抠图。沿用透明素材缓存、受击闪白与 Canvas 牛形象回退。

第 3 分钟首次生成，随后每四分钟出现一次。出生等待 4 秒，玩家进入 520 距离后原地蓄力；跟踪 1.2 秒、锁定 .6 秒，预警长 600、宽 100。以 900 速度冲完整条路线，每次最多结算一次 1.5 倍基础怪伤害；后摇 .8 秒后开始 5 秒冷却。攻击阶段不叠加接触伤害，蓄力与冲刺不被击退或推挤，冲刺不受减速。生命、体积和宝箱沿用精英规则。

`../audio/niulai-charge.wav` 原样复制用户提供的《妈妈~牛来！.wav》，冲刺开始播放，冲完允许播完；暂停续播、死亡停播、结束和重开清理，服从音量和静音。两张图与音频均接入单文件打包。

本次未运行测试、构建、应用或截图验证，效果由用户验收。

## 美团袋鼠精英

`kangaroo.png` 为贴近用户参考图的坐姿胖袋鼠常态，`kangaroo-windup.png` 为压身蓄力姿态。保留黄色身体、浅黄肚皮、大鼻子、歪头长耳、朝前大脚与右侧尾巴，以深色描边与扁平色块融入游戏。提示词记录于 `kangaroo-prompts.md`。

第 4 分钟首次出现，此后每 4 分钟出现。出生等待 4 秒，距离 ≤300 时蓄力 0.4 秒→瞬间起跳→空中追踪 1 秒→锁定 0.8 秒→下落 0.2 秒。半径 110，单次 1.5 倍普通怪伤害；收招 0.8 秒后冷却 5 秒。空中仅炸弹、叮咚鸡及其进化可以命中，死亡取消攻击，在预警圆心掉落宝箱。

`../audio/kangaroo-jump.wav` 原样复制用户提供的《你的胆子真是肥嘟嘟的.wav》（约 0.56 秒），起跳播放；落地重击使用合成音。两张图与上传音频接入普通加载及单文件打包。未运行测试、构建或游戏效果验证，由用户验收。

## 主角待机与行走图集

三只可选猫新增 `hakimi-animation.png`、`banana-cat-animation.png`、`hite-cat-animation.png`，每张为 3×2 六帧 PNG 图集，包含待机、眨眼和四帧交替迈步。提示词、来源及替换方法见 [animation-prompts.md](animation-prompts.md)。使用内置 image_gen 生成，首轮图集均带不透明背景，已保留结果，需用户抠图；未为透明背景重生或自动去背景。

动画加载器会拒绝不透明图集并回退旧立绘，避免显示背景块。用户保留尺寸及布局完成抠图、替换同名文件后刷新即可启用。动画相位由实际移动距离推进，待机和呼吸使用游戏时间，暂停冻结；受击不重启动画。脚底阴影与身体动效分离，普通与弓背形态平滑过渡。普通资源加载和单文件打包均已接入图集。

本次未运行测试、构建、应用或截图验证，效果由用户验收。

2026-09-23：取消玩家移动时的行走帧切换，移动固定使用普通姿态；保留待机眨眼、呼吸、移动起伏、倾斜、落脚尘及变身反馈。图集中行走帧保留但不播放。未进行测试，由用户测试。

2026-09-23 动画更新：恢复玩家移动帧动画，仅循环播放图集第 3、5 格（索引 2、4）的抬左脚与抬右脚姿态，跳过过渡帧。完整循环时长为原四帧动画的两倍，基础移速下每帧约 0.32 秒、完整循环约 0.65 秒，仍随实际移动距离推进；待机眨眼及暂停冻结沿用。未运行测试，由用户验收。
