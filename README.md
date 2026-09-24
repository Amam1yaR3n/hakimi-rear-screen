# 猫咪生存游戏

TypeScript、Vite 与原生 Canvas 2D 项目。开发约束见 [AGENTS.md](AGENTS.md)，玩法见 [游戏机制说明](docs/游戏机制说明.md)。

## 目录

- `src/`：游戏逻辑和 Canvas 绘制；`src/assets/` 为经 Vite 导入的技能图标、车辆与互动图片。
- `public/assets/`：运行时按路径加载的角色、音频及 Toy SDK。
- `docs/`：机制说明、清理记录；`docs/assets/` 保存素材说明和生成提示词。
- `scripts/`：发布打包脚本。
- `tests/`：保留的测试源文件，由用户按需执行。
- `output/`：生成的发布目录，不保存美术废稿和历史版本。
- 根目录 `toy-YYYY-MM-DD-N.zip`：最新发布压缩包，解压后入口为 `index.html`。

## 开发与打包

安装依赖使用 `pnpm install`，本地开发使用 `pnpm dev`。

生成并替换指定发布包：

```sh
pnpm release toy-2026-09-24-1
```

省略名称时默认使用上海时区当天日期与序号 1。发布脚本直接调用 Vite 生成生产资源，压缩完成后替换同名 ZIP，不运行测试。游戏效果由用户验收。

普通构建命令为 `pnpm build`；独立 HTML 构建命令为 `pnpm build:single`。这两个命令包含 TypeScript 类型检查。`dist/`、`output/`、截图产物和发布压缩包不纳入 Git。
