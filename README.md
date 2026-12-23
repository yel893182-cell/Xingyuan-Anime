# XingYuan-Anime

XingYuan-Anime 是一个轻量、纯静态的动漫资源浏览与播放站点。

## 本地预览

在仓库根目录启动任意静态服务器，例如：

```bash
python3 -m http.server 8080
```

然后访问 `http://localhost:8080`。

## 部署

推送到 `main` 分支后，GitHub Actions 会使用 Pages 工作流部署根目录中的 `index.html`。
