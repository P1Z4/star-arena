# 部署为公开网站 / Deploy as a Public Website

将「星环竞技场」部署到网上，让任何人通过浏览器访问。

## 方式一：Vercel（推荐，免费）

1. 把项目推到 GitHub（如尚未推送）：
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin https://github.com/你的用户名/仓库名.git
   git push -u origin main
   ```

2. 打开 [vercel.com](https://vercel.com)，用 GitHub 登录。

3. 点击 **Add New** → **Project**，导入该仓库。

4. 保持默认即可（Vercel 会读取根目录的 `vercel.json`）：
   - **Build Command**: `npm run build:web`
   - **Output Directory**: `dist-web`

5. 点击 **Deploy**。几分钟后会得到一个公开链接，例如：  
   `https://你的项目名.vercel.app`

---

## 方式二：Netlify（免费）

1. 将项目推送到 GitHub（同上）。

2. 打开 [netlify.com](https://netlify.com)，用 GitHub 登录。

3. **Add new site** → **Import an existing project** → 选择该仓库。

4. 构建设置由根目录的 `netlify.toml` 提供，无需改：
   - **Build command**: `npm run build:web`
   - **Publish directory**: `dist-web`

5. 点击 **Deploy**。完成后会得到类似：  
   `https://随机名.netlify.app`

---

## 方式三：本地构建后手动上传

在项目根目录执行：

```bash
npm install
npm run build:web
```

会生成 **`dist-web`** 文件夹。把该文件夹里的**全部内容**上传到任意静态托管（如 GitHub Pages、Cloudflare Pages、或自己的服务器）即可。

---

## 注意事项

- **登录 / 充值 / 英雄解锁** 当前使用浏览器 `localStorage`，换设备或清缓存会丢失；正式环境需接后端与数据库。
- 若使用 **GitHub Pages** 且项目在子路径（如 `https://用户名.github.io/仓库名/`），需在 `vite.config.ts` 中设置 `base: '/仓库名/'` 后重新构建。
