# 晚风双人匣（DuskForTwo）— iPadOS 编译与安装指南

本项目位于独立子目录 `dusk-for-two/`，采用 **Capacitor 9（Swift Package Manager 原生壳层）** 封装为原生 iPadOS App，支持完全离线运行、Apple Pencil 压感绘画、纯 Web Audio 柔和音效与氛围白噪音、以及原生高清 PNG 拍立得/小报导出。

---

## 方案 A：Windows + GitHub 云端自动编译（无需 Mac）

仓库根目录已内置工作流 `.github/workflows/build-dusk-for-two-ipa.yml`：

1. 将代码推送到 GitHub 仓库。
2. 在 GitHub 仓库打开 **Actions** → 选择 **`Build iPadOS IPA (DuskForTwo)`** → 点击 **`Run workflow`**。
3. 编译完成后，下载产物 **`DuskForTwo-iPadOS-unsigned.zip`** 并解压得到 `DuskForTwo-iPadOS-unsigned.ipa`。
4. 在 Windows 上使用 **Sideloadly** 或 **AltStore / SideStore** 签名安装到 **iPad Pro 2021（12.9 英寸）**。
5. 首次安装后，在 iPad **设置 → 通用 → VPN 与设备管理** 中信任开发者证书即可全屏运行。

---

## 方案 B：Mac + Xcode 真机直装

```bash
cd dusk-for-two
npm ci
npm run ios:sync
npm run ios:open
```

在 Xcode 中选择 `App` Target → **Signing & Capabilities** 勾选 **Automatically manage signing** 并选择你的 Team，连接 iPad Pro 后按 `Cmd + R` 运行。
