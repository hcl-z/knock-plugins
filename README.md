# knock-plugins

Knock 启动器的插件市场仓库：保存插件源码快照、作者构建好的插件包 zip，以及由 CI 生成的插件市场索引 `marketplace.json`。

**本仓库不从源码构建插件**：每个插件在作者自己的独立项目里用 `knock init` / `knock build` 构建，SDK 版本由该项目的 `nsh.lock` 决定；本仓库只收录源码快照和构建产物，CI 校验包内容与源码 manifest 一致后生成索引。

## 目录结构

```text
plugins/<插件 id>/plugin.json + src/...  插件源码快照（目录名必须等于 manifest 的 id，仅用于审阅/展示）
packages/<插件 id>.zip                   作者构建好的插件包（插件市场下载这个）
scripts/generate-marketplace.mjs         校验 packages/ 与 plugins/ 并生成 marketplace.json
marketplace.json                         插件市场索引（CI 在合并后自动更新）
```

## 添加或更新插件

在插件自己的独立项目目录里（已配置好 `nsh.json` / `nsh.lock` / `src/`）：

1. 在 `plugin.json` 里递增 `version` 或 `build`。
2. 本地运行 `knock build` 并安装 `dist/<id>.zip` 验证。
3. 在 `knock-plugins` 仓库副本 / 同级目录存在的前提下运行发布命令：

   ```bash
   knock publish --repo ../knock-plugins --commit --push
   ```

   `knock publish` 会在当前项目里构建 zip，把 `plugin.json`、`README.md`、`src/` 复制到 `plugins/<id>/`，把 zip 复制到 `packages/<id>.zip`，并重新生成 `marketplace.json`。

4. 也可以手动提交：把源码放在 `plugins/<id>/`，zip 放在 `packages/<id>.zip`，运行 `node scripts/generate-marketplace.mjs` 生成 `marketplace.json`。

合并到 `main` 后，GitHub Actions 的 `marketplace` 工作流会再跑一遍 `scripts/generate-marketplace.mjs`，校验包并提交更新后的 `marketplace.json`。

## 校验规则

`scripts/generate-marketplace.mjs` 在生成索引前会检查每个插件：

- `plugins/<id>/plugin.json` 与包内 `plugin.json` 完整一致（不一致说明源码改了但 zip 没重打包）；
- 包内包含每个命令的 `bundles/<命令名>.js`、小组件的 `bundles/widget-<名称>.js`、资源入口的 `bundles/resources.js`；
- 目录名与 manifest 的 `id` 一致。

## 本地开发源码快照

只想在本机跑某一款插件时，直接进入 `plugins/<id>/` 运行 `knock dev` 或 `knock build`：`knock` 会自动生成 `nsh.json`、从 `github:hcl-z/knock` 引入 `knock-sdk` 并生成 `nsh.lock`（这些生成文件已加入 `.gitignore`，不需要提交）。

## 插件包

- zip 内是 `plugin.json` 和 `bundles/<命令名>.js`（widget 是 `bundles/widget-<name>.js`，resources 是 `bundles/resources.js`）。
- `marketplace.json` 里每个插件的 `hash` 是包内文件按路径排序后的 sha256（路径 + `\0` + 内容 + `\0`），与 Knock 安装时的校验一致。
- 下载地址指向本仓库 `main` 分支的 raw 文件：`https://raw.githubusercontent.com/hcl-z/knock-plugins/main/packages/<插件 id>.zip`。

## 插件 SDK

每个插件项目通过 `github:hcl-z/knock` 或本地路径引入 `knock-sdk`，从 `knock-sdk`、`knock-sdk/ui`、`knock-sdk/storage` 导入宿主 API、组件与存储；SDK 版本由插件项目自己的 `nsh.lock` 锁定，不同插件可以使用不同 SDK 版本。本仓库不维护共享的 `nsh.json` / `nsh.lock`，也不会重建任何插件。
