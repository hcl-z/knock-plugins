# knock-plugins

[Knock](../) 启动器的插件仓库：插件源码、打包好的插件 zip，以及由 CI 生成的插件市场索引 `marketplace.json`。

## 目录结构

```text
plugins/<插件 id>/plugin.json + src/...  插件源码（目录名必须等于 manifest 的 id）
packages/<插件 id>.zip                   打包好的插件包（插件市场下载这个）
sdk/plugin-sdk.ts                        插件 SDK：命令上下文、结果上报、no-view 包装
scripts/build.mjs                        本地构建：nsh build 各入口并打包 zip
scripts/generate-marketplace.mjs         由 plugins/ 和 packages/ 生成 marketplace.json
marketplace.json                         插件市场索引（CI 在合并后自动更新）
nsh.json / nsh.lock                      构建依赖（nsh-icon / nsh-icon-lucide）
```

## 添加或更新插件

1. 在 `plugins/<插件 id>/` 下放 `plugin.json` 和 `src/`（入口文件用 `nsh build` 能单独构建）。
2. 在 `plugin.json` 里递增 `version` 或 `build`。
3. 本地构建（需要装好 `nsh` 和 Node）：

   ```bash
   node scripts/build.mjs
   ```

   会重新生成 `packages/<插件 id>.zip` 和 `marketplace.json`。
4. 把源码、`packages/` 和 `marketplace.json` 一起提交，开 PR。

合并到 `main` 后，GitHub Actions 的 `marketplace` 工作流会再跑一遍 `scripts/generate-marketplace.mjs`，有变化就提交更新后的 `marketplace.json`。

## 插件包

- zip 内是 `plugin.json` 和 `bundles/<命令名>.js`（widget 是 `bundles/widget-<name>.js`，resources 是 `bundles/resources.js`）。
- `marketplace.json` 里每个插件的 `hash` 是包内文件按路径排序后的 sha256（路径 + `\0` + 内容 + `\0`），与 Knock 安装时的校验一致。
- 下载地址指向本仓库 `main` 分支的 raw 文件：`https://raw.githubusercontent.com/hcl-z/knock-plugins/main/packages/<插件 id>.zip`。

## 插件 SDK

`sdk/plugin-sdk.ts` 是宿主提供的插件 SDK 副本（宿主还没把 SDK 发布成包，插件暂时相对引用它）：

- `commandContext()`：读取命令 id、参数、偏好、触发 payload、是否后台。
- `report(result)`：回传结果，支持 `effect`（关闭视图/隐藏启动器/还焦点/粘贴/提示）。
- `runNoView(handler)`：no-view 命令的包装。

插件里用 `import { ... } from '../../../sdk/plugin-sdk'` 引用。
