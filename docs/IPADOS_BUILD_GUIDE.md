# 麻薯双人桌（MochiDuel）— 原生 iPadOS App 编译与安装指南

本项目已通过 **Capacitor 9（Swift Package Manager 原生壳层）** 完成 iPadOS 原生工程封装，完整保留全部 10 款小游戏、锦标赛模式与离线单机能力，并额外接入：
- **原生 Taptic 触觉反馈**（落子、吃子、挡板、封格、将军、答对/答错/胜利自动匹配轻/中/重/成功/警告/报错震感）
- **原生全屏沉浸与状态栏控制**（`UIRequiresFullScreen = true` 禁用意外分屏/侧滑、`UIStatusBarHidden = true`、`#FFFBF2` 暖纸启动画面与不透明 `1024×1024` 软糖熊图标）

---

## 方案 A：纯 Windows + GitHub 云端自动编译（推荐，无需 Mac）

如果你目前只有 Windows 电脑，可以通过仓库内置的 [build-ios-ipa.yml](file:///d:/Gemini/Antigravity_projects/sry/entertain/.github/workflows/build-ios-ipa.yml) 在 GitHub 云端 macOS Runner 上自动编译未签名 `.ipa` 安装包，再通过免费侧载工具装到你的 **iPad Pro 2021（12.9 英寸）**：

1. **上传项目到 GitHub 仓库**（私有或公开仓库均可，确保提交 `src/`、`public/`、`ios/`、`.github/`、`package.json`、`package-lock.json`、`capacitor.config.ts` 等文件）。
2. 打开 GitHub 仓库的 **Actions** 标签页 → 选择左侧 **`Build iPadOS IPA (MochiDuel)`** → 点击右上角 **`Run workflow`**。
3. 等待约 3–5 分钟编译完成后，在工作流底部 **Artifacts** 下载 **`MochiDuel-iPadOS-unsigned.zip`**，解压得到 `MochiDuel-iPadOS-unsigned.ipa`。
4. **在 Windows 上安装到 iPad Pro**：
   - 使用 **Sideloadly**（Windows 免费，数据线连接 iPad + 登录自己的免费 Apple ID 即可一键签名安装，每 7 天点一次续签或开启 Wi-Fi 自动续签）；或
   - 使用 **AltStore / SideStore**（安装后可在 iPad 上直接局域网/Wi-Fi 自动续签）。
5. 首次安装后，在 iPad 的 **设置 → 通用 → VPN 与设备管理** 中点击信任你的 Apple ID 开发者证书，即可在桌面点击「麻薯双人桌」全屏畅玩。

---

## 方案 B：使用 Mac + Xcode 真机直装或上架 App Store / TestFlight

如果你手头有 Mac，可直接用 Xcode 编译签名安装，**7 天签名限制也可用付费开发者账号（\$99/年）彻底解除**：

1. 在 Mac 上拉取项目目录并安装依赖、同步最新构建：
   ```bash
   npm ci
   npm run ios:sync
   ```
2. 用 Xcode 打开原生工程：
   ```bash
   npm run ios:open
   ```
   （或直接在 Finder 中双击打开 `ios/App/App.xcodeproj`）
3. 在 Xcode 左侧选中 `App` Target → **Signing & Capabilities**：
   - 勾选 **Automatically manage signing**
   - 在 **Team** 中选择你的 Apple ID / Developer 账号
   - 若提示 Bundle ID 已被占用，将 `com.mochiduel.app` 改为你自己的唯一标识（如 `com.yourname.mochiduel`）
4. 用数据线连接 **iPad Pro 2021**，在顶部设备栏选择你的 iPad，按下 **`Cmd + R`（▶ 运行）** 即可直接装入 iPad 桌面；如需分发给好友或上架，点击菜单 **Product → Archive** 上传至 TestFlight / App Store Connect。

---

## 日常修改游戏代码后的更新命令

每次修改前端 `src/` 代码后，在项目根目录运行：

```powershell
npm.cmd run build
npx.cmd cap copy ios
```

（在 Mac 上推荐直接运行 `npm run ios:sync` 同步插件与构建产物。）
