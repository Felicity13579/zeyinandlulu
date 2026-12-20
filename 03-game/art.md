# 泽音与 lulu 大乱斗 · 角色贴图

本页保留了早期角色重制和后续换龙时的生图指令。如今用 [play/assets](play/assets) 下的 7 张 PNG，四张 boss_ 文件已经是玩家皮肤，另有四龙图集和主页贴纸。角色参考在 [海报参考图目录](../01-poster/refs)。AI 音用的是《星环少女的冷蓝烟火-2》，与横版海报所用紫发参考有区别。

可用同名透明 PNG 替换任意一张贴图，刷新页面即可。游戏有矢量回退，复现美术仍要带齐贴图。

| 角色 | 贴图 | 参考图 |
|---|---|---|
| lulu | lulu.png | 金瞳猫咪蓄力拍击.png |
| AI音 | boss_ai.png | 星环少女的冷蓝烟火-2.png |
| 旗袍音 | boss_qipao.png | Q版粉发鹿簪持扇少女.png |
| 天使音 | boss_angel.png | 冰蓝翼羽歌姬战姿-3.png |
| 女王音 | boss_queen.png | 白底角色与粉穗长鞭-4.png |

建议使用方形画布、全身居中、透明背景。HTML 里的 `charSprites` 管理各张图的路径、大小和脚底位置。配套猫咪原画为 1254 × 1254 像素。如果换成同尺寸不同姿势的猫，请将 `pawRig` 设为 `false`，关闭针对配套原画的前爪分区。换图时建议让项圈与原图位置一致，方便叠加流派挂饰。

## 制作记录

这五张透明贴图使用内置 imagegen 生成，各自采用上表所列的参考图。下方是完整公共提示词，每次在末尾接上对应角色的细节。

```text
Use case: background-extraction
Asset type: HTML5游戏透明底全身贴图，正方形 PNG。第一张图片是编辑目标。精确抠出原图中的单个角色，清除白色背景和边缘白边，背景为真正透明 alpha，人物本身的白色细节完全不透明。保持该图中原画的构图、Q版比例、长相、表情、姿势、服饰细节、色彩与画风不变。保留完整轮廓，主体居中，四周留3%左右透明空间，无裁切、无地面、无投影，无文字，无贴纸描边。特别保留：
```

### lulu.png

圆滚滚的炭黑猫，圆形琥珀金眼眶，粉色皮质项圈和铃铛，粉耳，翘尾巴，右侧抬起的粉肉垫小猫爪

### boss_ai.png

短紫发、星环小行星、星芒发夹、黑色舞台服、蓝眼睛，保持向左伸手姿势，将指尖烟火改成几颗细小的冷蓝星光，去掉烟卷。

### boss_qipao.png

粉色长发、鹿角发簪、红色绳结流苏、白毛披肩、红金锦鲤旗袍和向左挥出的蓝白金折扇、鞋子

### boss_angel.png

白色双翼、粉发、百合、粉色猫耳光环，白金百褶裙、蓝色胸饰与绑带鞋。保持原姿势，去掉身前悬空的蓝色声波（月牙将由游戏动态绘制），保留完整手指。

### boss_queen.png

眼镜、粉发盘发、蓬松白色毛领、黑色服装和金属链，粉格手提包和挂件小猫，手持长鞭与粉穗。


# 四阶段龙形首领

当时的战斗预览来自游戏的 Canvas 画布，使用独立测试副本分别触发四个阶段。测试副本设置了起始站位和技能时机，正式版按原版规则出场。

[透明底贴图](play/assets/dragons.png) 由内置图像生成工具制作。图中四格依次为左上雷龙、右上翠风龙、左下冰龙、右下熔岩龙。以下为贴图使用的提示词。

Create a TRANSPARENT PNG GAME SPRITE SHEET with exactly FOUR separate original terrifying fantasy DRAGONS for an existing colorful top-down 2D game. Single SQUARE canvas, uniform 2x2 grid, no frames, no text, no labels, no border, alpha all around. Each dragon fits fully within its own quadrant, occupying about 87% of the width and 84% of the height. Each creature centered in its quadrant. A clear transparent empty gap along both middle axes. No contact or overlap, no cropping. No ground, no cast shadows, no attacks or projectiles, no ambient particles, no drop shadow or outer glow.
Art direction: highly readable premium hand-pixelled 32-bit arcade boss sprites, vivid luminous cel-shaded clusters, polished Japanese fantasy RPG sprite artistry, dark 2-pixel stepped contour and sharp highlights. Clear bold silhouettes at small scale on bright grass. Chunky ferocious reptilian beasts with big expressive roaring dragon heads, distinct long tooth-lined snouts and short muscular powerful bodies. Show the entire creature with two prominent raised bat-like wings making a broad V, a coiled pointed tail off to the right, two mighty forelimbs with heavy claws and two hind legs. All FOUR in the same slightly elevated 3/4 frontal view, the huge head facing LEFT and slightly toward the viewer in the left-middle part of the sprite, jaws open with fangs and a luminous inner mouth. Paws at lower center. Keep them imposing mature monster bosses, no baby dragons, no riders, no humanoids, no props. Give each a very different silhouette, head crest and elemental colors.
TOP LEFT: cobalt thunder wyrm. Angular ultramarine scaled armor, shining electric cyan mouth, two big swept-back gilded horns, gold accents and vivid lightning forks etched into the dark blue wing membranes.
TOP RIGHT: emerald jade wind drake. Elegant sinuous jade green dragon with a teal crest, branching gold antler horns, bright chartreuse raised leaf-blade wings, two flowing ivory whiskers, green scales and gold belly.
BOTTOM LEFT: white frost dragon. Majestic broad white-silver armored beast with several crystalline icicle crown horns, angular glacial icy cyan and periwinkle faceted crystal wings, sapphire chest gem, deep blue shadows. Emphasize snowy white dominant color.
BOTTOM RIGHT: infernal lava dragon. Stocky, powerful volcanic obsidian black dragon, heavy curved ram horns, molten orange-red glowing cracks between basalt plates, vivid scarlet and blazing orange ragged wings, glowing yellow open maw. 
This is a usable game art sprite atlas, exactly FOUR independent, equally sized, full-bodied dragon sprites. Solid opaque interiors, totally transparent background.


## 红黑主页怎样从效果图变成可点的按钮

[当时选中的方案 B](play/assets/lobby_stickers.png) 是 1672 × 941 的整幅画面。它保留了旧的“泽音图鉴”字样。后来在[可交互备战页](screens/备战换肤.png)中加入换肤并改成巨龙图鉴，不能直接把效果图整张铺在画布上。

1. AI 在图上量出 5 个猫头像和 4 个特技图。用 `streetFrames` 保存每块斜卡的顶部 x、底部 x、顶边、底边和取样宽度。标题和卡片插画取自原图，角色、文字与选择状态由程序按当前配置更新。
2. 最初自动测试能点到九个区域，浏览器里插画却被裁出了卡框。修正采样坐标，再核对粗描边、勾选标记、平板竖屏角色比例。换图时先看 `streetReady` 的尺寸条件，然后逐项重标坐标。
3. 按钮会倾斜，`streetHit` 把指针反算回卡片本地坐标再判定。测试时点最左、正中、最右和两个相邻斜边，还要看实际画面，防止出现“能按但看不见”的情况。

### 方案 B 当时的生图记录

这是 AI 将创作者需求展开后的图像生成记录。旧图只有两排选项。若在最终版重新设计，请额外保留五款皮肤入口，按当前图鉴和文案出图。作为角色参考可用 [LULU 原画](../01-poster/refs/金瞳猫咪蓄力拍击.png)。

```text
Use case: compositing, high fidelity game UI mockup.
Edit the supplied lulu character image by extending the canvas and integrating lulu directly into ONE finished, full-bleed Chinese game lobby screenshot. Output a landscape 16:9 image, target 2048 × 1152. No mock device, no margins, no side-by-side alternatives or annotations. Preserve the original mascot's proportions, cute tiny smile, round dark charcoal fluffy body, huge round amber-gold ring eyes with white catchlights, pink inner ears, raised paw with four pink toe pads, pink collar with a little golden bell, and fluffy curled tail. One large full-body cat on LEFT, its feet planted on a low minimalist illuminated stage pedestal, head clear of the title, ample breathing space. Use miniature expressive portraits of this SAME cat for the five loadout choices, different collar colors and expressions, never hats.
Layout and lettering are crucial. All Chinese text is sharp, correct simplified Chinese, no quotation marks. A bold little red rectangular broadcasting tally with a white dot and the exact text "LIVE" at upper left, next to a big custom heavy forward-italic Chinese title "对抗路直播间" (six characters, exactly 对 抗 路 直 播 间, on one line, no subtitle). Top right aligned compact control group: an open-book icon with "泽音图鉴", a speaker-with-waves icon button and a fullscreen four-corners icon button. The RIGHT half is a tightly organized loadout with two distinct horizontal rows: an upper row of EXACTLY FIVE equally sized colorful small portrait slots, one per cat, and a lower row of EXACTLY FOUR large colorful skill tiles, one per ability. Clean black ink keylines and hard offset black shadows. Selected first slot in each row has a strong bright outline and an unambiguous checkmark. The four skill icons from left to right: a red and white little racing instructor car with C1, a red packet of potato chips with a paw print, a floating golden halo with two small white wings, a multicolored lightning bolt. Directly under the skill row ONE short line "C1女王 · 召唤教练车冲锋并眩晕敌人". Place a very bold wide electric lemon-yellow CTA in the lower right with a pronounced hard black offset shadow, a small black paw mark and exact four-character big bold black label "开始战斗". Bottom left, single small readable semi-transparent controller hint line, verbatim "WASD 移动 · 左键射击 · 右键特技". Restrict other text to the section titles specified below and two extremely subdued semi-transparent danmaku in the background, "加油！" and "好闪！". No extra menus or currencies, no random letters. Use generous spacing, clean hierarchy, readable at actual play size.
Strict exclusions: no trees, forest, foliage, wood stumps, green environment, ribbons, ornate gold filigree, decorative fantasy frame, sunburst rays, speed-line burst, scattered stars, sparkles, confetti, clutter, watermark or real game logos.
ART DIRECTION — graphic streetwear arcade, physical screen-printed stickers and cut-paper street sports poster design, a very bold alternative with an asymmetrical diagonal split layout. Inky off-black warm charcoal underground streaming stage, a single broad vermilion red angular painted field behind the cat ONLY, dark ghosted oversized paw motif on the wall, a few carefully placed monochrome checker squares and low-contrast halftone screen printing along outer edges; never a radial pattern. Soft pool of light under the character. Re-ink the same cat as a beautifully illustrated punchy cel-shaded die-cut sticker, thick expressive dark contour with thin cream cut line, rich red rim light, intact lovable face, large dynamic raised paw and curled tail. Plant it on a low slightly foreshortened trapezoidal black stage with a red-orange luminous edge and checker accent. Title very bold ivory italic hand-crafted condensed angular brush-block Chinese with thick black extrusion and a subtle vermilion offset print. The right half is a highly legible composition of bold tilted trading-card stickers with thick black outlines and off-white cut edges, free floating on a clean charcoal background with NO big panel. Bright white text next to small red block markers, section headings "流派选择" and "特技选择". In first row FIVE punchy cat cards slightly sheared forward, five distinct portraits and collar colors against saturated turquoise, orange, purple, pink, ice-blue tiles; second row FOUR wide illustrated skill stickers on warm dark slate with a small cream accent. Selected items popped up with thick acid yellow border and black tick on a yellow corner. Below, skill caption on clean matte charcoal, then an enormous hot yellow tilted parallelogram fight button with big black lettering and a chunky black hard shadow, subtle black checker patch at far right edge. Top-right buttons are angular ivory icon decals. Bold magazine-like negative space, restrained printed texture, crisp alignment, serious professional arcade game art with playful personality. Avoid sci-fi cyan console borders or blue environment.
```
