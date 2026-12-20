# 用工程重建 1080p 英文首版

[对照 16 帧成片画面](preview.jpg) · [镜头设计](README.md) · [逐镜执行表](PV_分镜方案/shots.md)

公开仓库提供预览图和重建工程，视频文件需要在本地生成。出片时保留整个仓库的目录结构，PV 和游戏共用四张透明角色图。下面的命令从仓库根目录开始，使用 Windows PowerShell。请在干净的工程副本中操作，配乐脚本会写入同名 WAV。

## 1 · 先检查输入

准备 Node.js 24 和 npm、Python 3.12、可运行 ModernGL 的桌面 OpenGL 环境，以及包含 libx264、AAC 和 ebur128 的 FFmpeg。本项目使用系统字体，尤其是 Impact、Arial、Bodoni MT、Garamond 和 Times New Roman。换字体后要人工复查字宽。重建时为三维底片、视频和中间文件预留约 12 GB 可用空间。

```powershell
node kit.cjs check
node --version
python --version
ffmpeg -version
Set-Location -LiteralPath '02-pv'
npm install
python -m venv .venv
$py = (Resolve-Path '.venv/Scripts/python.exe').Path
& $py -m pip install -r requirements.txt
Set-Location -LiteralPath 'PV_首版/源代码'
```

如果 FFmpeg 没有加入 PATH，跳过上面的 `ffmpeg -version`，把本机可执行文件的完整路径设到 `$env:PV_FFMPEG`。四个需要 FFmpeg 的脚本都会读取这个变量。初次安装依赖通常需要联网，后续渲染使用本地素材。

## 2 · 用少量画面验证环境

```powershell
node render.cjs sample 505 563 1367 1422 1501 1622 1682
& $py world.py
```

- 查看 `../work/check.jpg`。这七帧无需三维底片，能检查技能牌和四套服装。若缺图，先检查是否把 `03-game` 和 `02-pv` 放在同一层。
- 查看 `../work/gpu.jpg`。这里是三维场景的 24 个采样时刻。若创建 OpenGL 上下文失败，先检查显卡驱动和桌面显示环境。这个命令只生成试样，完整底片需要下一步。
- 工作目录默认是 `02-pv/PV_首版/work/`。需要换盘时，在采样之前把 `$env:PV_TEMP` 设为同一个可写目录的绝对路径。Python 和 Node 必须使用相同的位置。

## 3 · 重建配乐、底片和成片

确认上一条命令成功后再继续。新开终端时，先回到 `02-pv/PV_首版/源代码`，把 `$py` 重设为 `(Resolve-Path '../../.venv/Scripts/python.exe').Path`。

```powershell
node score.cjs
node mix.cjs
& $py world.py full
node render.cjs all
node verify.cjs
```

| 哪一步 | 会产生什么 | 失败时先看哪里 |
|---|---|---|
| score、mix | 上级目录的 `原创配乐.wav` 和 `混音.wav` | 需要 FFmpeg。混音脚本识别前一步专用的 48 kHz、16 位双声道 WAV 头 |
| world full | 1,271 张 RGBA 三维底片，约 10.5 GB | 只有需要三维场景的帧生成文件。检查磁盘、显卡、`PV_TEMP` |
| render all | 工作目录中的 P01 至 P10 无声片段，再合成上级目录的 `对抗路直播间_英文PV_v1.mp4` | 默认并行三段。内存紧张时改用 `node render.cjs 1 2 3 4 5 6 7 8 9 10` 串行，再执行 `node render.cjs join` |
| verify | 解码两条流、检查视频时间戳和片尾，输出响度和上级目录的 `画面预览.jpg` | 预期打印 `Frames 2157 seconds 86.28` 和 `OK`。视觉检查再看 [README](README.md) 的验收点 |

### 只改一段或换音轨

`render.cjs` 会跳过已存在的分段，并拒绝覆盖已有母版。改了贴图却看不到变化时，先检查是否复用了旧缓存。例如只改 54 秒附近六边牌，在已有全片缓存的情况下执行以下命令。示例使用默认工作目录，保留旧版。

```powershell
Rename-Item -LiteralPath '../work/P07.mp4' -NewName 'P07.before.mp4'
$env:PV_MASTER = '对抗路直播间_英文PV_v2.mp4'
node render.cjs 7
node render.cjs join
node verify.cjs "../$env:PV_MASTER"
```

只换音频时，先另存旧混音，再把新混好的 86.28 秒 WAV 放到 `../混音.wav`，用新文件名直接执行 `join` 和 `verify`。如果同时要跟唱词调整画面，需要更新相应分段。改三维几何时另设一个空工作目录，顺序运行 `world.py full`，再重新渲染。几何体首次出现时消耗随机数，局部补帧可能改变同一场景的形状。

## 4 · 文件从哪里来

| 输入 | 作用 |
|---|---|
| [逐镜时间轴](PV_分镜方案/逐镜时间轴.json)、[英文歌词](PV_分镜方案/英文歌词_预排.srt) | 使用 JSON 驱动渲染。SRT 帮助人工校句，修改 SRT 不会改变画面 |
| [20 个技能图标](PV_分镜方案/技能图标)、[17 张浮雕贴图](PV_首版/源代码/metalAssets) | 原图标用于双环，也提供轮廓参考。浮雕包含 8 张方牌和 9 张六边牌，已烘焙，可直接读取 |
| [4 张透明立绘](../03-game/play/assets)、[实战截图](换肤与巨龙图鉴_预览/AI音与苍雷巨龙.png) | 立绘按 AI 音、女王音、旗袍音、天使音排序。截图保留拍片时的草地，后来的黑红地图由这支 PV 启发 |
| [星轨 SVG](泽音_星轨徽章/泽音_星轨.svg)、[分层 ZIP](泽音_星轨徽章/泽音_星轨_PV分层.zip) | 片尾叠 SVG，片头从 ZIP 取 `PNG_4096/07_Bell.png`。保留压缩包，无需手工解压 |
| [源码目录](PV_首版/源代码)、[Node 依赖](package.json)、[Python 依赖](requirements.txt) | 含画面、配乐、混音、编码和验证代码。启动命令在上文 |

**与制作时工程的差别**　发布版按相对路径读取角色，`posters.cjs` 直接使用 `assets.posters`。时间轴改用包内路径，删除外部素材的文件指针，保留原始镜号与计时。配乐和混音脚本额外支持环境变量。没有打包第三方原片、切片、原片截图、原声、系统字体、旧缓存或依赖二进制。分镜方案中的参考视频字段只说明当时的创作过程。

**本次复建记录**　在 Windows 上使用 Node 24.22.3、Python 3.12、FFmpeg 9.0.2 和上述版本依赖，从空缓存生成三维底片、配乐、混音和十段视频。输出的 WAV 和高清 MP4 与项目保存的原件逐字节一致。全片解码通过，25 fps、2,157 帧、86.28 秒，综合响度约 −15.2 LUFS。跨平台渲染受显卡、字体和编码器影响，可按以上画面和时间点验收。

高清原版 MP4 的 SHA-256 为 `189d861c62f8ef5ccef987c52e7e17ed07f0827b21a26689d445b1c22ff5a0f4`，可用于在同一环境下比对本地重建结果。
