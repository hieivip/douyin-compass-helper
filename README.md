# 罗盘视频下载助手 · Douyin Compass Helper

![罗盘视频下载助手](docs/banner.png)

**抖音电商运营的竞品素材采集工具。** 粘贴抖音分享链接，一键保存视频原片（最高码率、无水印源），用于竞品素材拆解与运营复盘。罗盘短视频榜的批量下载与榜单数据导出正在开发中。

> A Chrome extension for Douyin (TikTok China) e-commerce operators to collect competitor video materials for analysis. Paste a share link to save the original-quality video. Compass rank-page batch download and data export are in development.

## 功能

- ✅ 粘贴分享链接 / 整段分享文案 / 作品 ID，自动识别解析
- ✅ 显示作者、文案、时长、封面，可选画质，默认原画（最高码率）
- ✅ 只取 `play_addr` 无水印源，绝不取带水印的 `download_addr`
- ✅ 下载文件自动归档到 `罗盘视频/` 子文件夹，命名为 `作者_标题_作品ID.mp4`
- ✅ 最近下载历史，一键重新下载
- 🚧 罗盘短视频榜页内批量下载（开发中）
- 🚧 榜单数据导出 CSV（开发中）

## 安装

目前通过开发者模式安装（上架 Chrome 应用商店在计划中）：

1. 在 [Releases](https://github.com/hieivip/douyin-compass-helper/releases) 下载最新版 zip 并解压
2. Chrome 地址栏打开 `chrome://extensions`，右上角打开**开发者模式**
3. 点**加载已解压的扩展程序**，选中解压出的文件夹
4. 工具栏出现红色下载图标，点开即可使用

## 使用

1. 复制一条抖音分享链接（整段分享文案也可以，插件自己找链接）
2. 在插件弹窗粘贴，点**解析**（或 `Ctrl+Enter`）
3. 选画质（默认原画），点**下载视频**

## 工作原理

- 短链还原：`v.douyin.com/xxx` 跳转后取得作品 ID
- 解析走抖音移动端 feed 接口（无需登录、无需签名）；该接口拒绝桌面 UA，插件用 `declarativeNetRequest` 规则仅把发往该接口的请求 UA 改为移动端，不影响正常浏览
- 接口为非公开接口，可能随平台调整失效；失效时插件会明确报错，不会悄悄下载带水印版本

## 隐私

插件只在你主动粘贴链接并点击解析时才发请求；不收集、不上传任何数据；不读取浏览记录；下载历史只存在本地浏览器里。

## 免责声明

本工具仅供学习研究与竞品分析使用。下载的视频版权归原作者所有，如需转载或商用，请事先取得原作者授权。使用本工具产生的任何后果由使用者自行承担。

## 路线图

- [ ] v0.3 罗盘短视频榜页内注入下载按钮 + 批量下载
- [ ] v0.4 榜单数据一键导出 CSV/Excel，下载去重，Edge 兼容
- [ ] v1.0 稳定版 + Chrome 应用商店上架

## 参与

欢迎提 Issue 反馈问题或功能建议，尤其是接口失效的报告（附上报错截图即可，**请勿附带 Cookie 或 HAR 文件**）。

## License

[MIT](LICENSE)
