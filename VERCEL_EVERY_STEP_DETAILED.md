# Deploy 星环竞技场 to Vercel — Every Step, Every Action

Same level of detail for **every** step. Do them in order. Do not skip.

---

# STEP 1: Install Git

Do these in order.

---

## 1.1 — Open the Git download page

1. Open your web browser (Chrome, Edge, Firefox, etc.).
2. Click once in the **address bar** at the top (where you type URLs).
3. Type exactly:
   ```
   https://git-scm.com/downloads
   ```
4. Press **Enter**.
5. The Git for Windows download page will load.

---

## 1.2 — Download the installer

1. On the page, find the section that says **Windows** or **Standalone Installer**.
2. Click the link that says something like **"Click here to download"** or **"64-bit Git for Windows Setup"** (or the version that matches your PC: 64-bit for most).
3. A file will download (e.g. `Git-2.43.0-64-bit.exe`). Wait until the download finishes. Check your **Downloads** folder if you’re not sure.

---

## 1.3 — Run the installer

1. Open your **Downloads** folder (or where the file was saved).
2. Double‑click the file you downloaded (e.g. `Git-2.43.0-64-bit.exe`).
3. If Windows asks **"Do you want to allow this app to make changes?"**, click **Yes**.
4. The Git Setup window will open. You will see a welcome screen.

---

## 1.4 — Go through the installer screens

1. **Welcome:** Click **Next**.
2. **Select destination location:** Leave the default path. Click **Next**.
3. **Select components:** Leave all checkboxes as they are. Click **Next**.
4. **Choosing the default editor:** Leave **Use Visual Studio Code as Git's default editor** or **Use Vim** — either is fine. Click **Next**.
5. **Adjusting the name of the initial branch:** Leave **Let Git decide** (or **Override the default branch name for new repositories** with `main`). Click **Next**.
6. **PATH environment:** Leave **Git from the command line and also from 3rd-party software** selected. Click **Next**.
7. **SSH executable:** Leave default. Click **Next**.
8. **HTTPS transport backend:** Leave default. Click **Next**.
9. **Line ending conversions:** Leave **Checkout Windows-style, commit Unix-style**. Click **Next**.
10. **Terminal emulator:** Leave default. Click **Next**.
11. **Default behavior of `git pull`:** Leave default. Click **Next**.
12. **Credential helper:** Leave default. Click **Next**.
13. **Extra options:** Leave defaults. Click **Next**.
14. **Experimental options:** Leave unchecked. Click **Install**.
15. Wait until the progress bar finishes. When you see **Completing the Git Setup Wizard**, click **Finish**.

---

## 1.5 — Restart terminal / Cursor

1. If Cursor (or VS Code) is open, close it completely (File → Exit or close the window).
2. If any **Command Prompt** or **PowerShell** window is open, close it.
3. Open **Cursor** again and open your project folder (File → Open Folder → your project, e.g. **E:\AI**).
4. Step 1 is done. Git is installed. Continue to Step 2.

---

# STEP 2: Create a GitHub account

Do these in order.

---

## 2.1 — Open GitHub

1. In your browser, click the **address bar**.
2. Type:
   ```
   https://github.com
   ```
3. Press **Enter**.
4. You will see the GitHub home page.

---

## 2.2 — Start sign-up

1. On the **top right** of the page, find the green button that says **Sign up**.
2. Click **Sign up** once.
3. You will be taken to a page that says **Create your account** or **Join GitHub**.

---

## 2.3 — Enter your email

1. Find the box labeled **Email**.
2. Click inside the box.
3. Type your **real email address** (the one you can access).
4. Tab or click to the next field. GitHub may check that the email is not already used.

---

## 2.4 — Create a password

1. Find the box labeled **Password**.
2. Click inside it and type a **password** you will remember.
3. GitHub will show requirements (e.g. at least 15 characters, or 8+ with a number and lowercase). Make sure the message turns green or says the password is valid.
4. Do not share this password.

---

## 2.5 — Choose a username

1. Find the box labeled **Username**.
2. Click inside it and type a **username** (e.g. `johndoe2024`). Only letters, numbers, and hyphens. No spaces.
3. If GitHub says the username is taken, try another (e.g. add numbers). Remember this username — you will use it in the repo URL and when pushing code.

---

## 2.6 — Verify you are not a robot

1. If you see **Verify your account**, complete the puzzle (e.g. click the right images or type the letters shown).
2. Click **Create account** (or **Next** if there is another screen first).

---

## 2.7 — Confirm email (if asked)

1. Check the inbox of the email you used.
2. Open the email from **GitHub** (subject like “Verify your email address”).
3. Click the **link** in the email.
4. You will be taken back to GitHub and should see your dashboard or home. You are now logged in. Step 2 is done. Continue to Step 3.

---

# STEP 3: Put your project on GitHub

Do these in order. (Same as in `STEP_3_GITHUB_DETAILED.md` — full detail here.)

---

## 3.1 — Open your project in Cursor

1. Open **Cursor** (double‑click the Cursor icon).
2. In the top menu bar, click **File**.
3. In the dropdown, click **Open Folder**.
4. In the window that opens, go to the drive and folder where your game is (e.g. **E:\AI**).
5. Click the **AI** folder once to select it.
6. Click **Select Folder** (bottom right).
7. The left sidebar should show your files (`package.json`, `src`, `index.html`, etc.). You are in the right folder.

---

## 3.2 — Open the terminal

1. In the menu bar, click **Terminal**.
2. Click **New Terminal** (or press **Ctrl+`**).
3. A panel opens at the bottom. The last part of the line should be like `E:\AI>` or `PS E:\AI>`. If not, use File → Open Folder again and choose **E:\AI**.

---

## 3.3 — Run `git init`

1. Click inside the terminal.
2. Type:
   ```
   git init
   ```
3. Press **Enter**.
4. You should see: `Initialized empty Git repository in E:/AI/.git/` (path may differ). If you see `'git' is not recognized`, finish Step 1 (install Git) and restart Cursor, then repeat 3.1–3.3.

---

## 3.4 — Run `git add .`

1. Type:
   ```
   git add .
   ```
   (Space between `add` and the dot.)
2. Press **Enter**. No output is normal.

---

## 3.5 — Run `git commit`

1. Type:
   ```
   git commit -m "Star Arena game - initial commit"
   ```
   (Quotes are required.)
2. Press **Enter**.
3. You should see something like `[main (root-commit) ...]` and `XX files changed`. If it asks for your name/email, run (use your real name and email):
   ```
   git config --global user.email "you@example.com"
   git config --global user.name "Your Name"
   ```
   Then run the `git commit` command again.

---

## 3.6 — Open GitHub in the browser

1. In the browser, go to **https://github.com**.
2. Log in if needed. You should be on the GitHub home/dashboard.

---

## 3.7 — Start creating a new repository

1. Top right of GitHub, click the **+** button (next to your profile picture).
2. In the dropdown, click **New repository**.

---

## 3.8 — Fill in the repository form

1. **Repository name:** Click the box and type `star-arena` (or another name; only letters, numbers, hyphens).
2. **Description:** Optional; you can type `Star Arena card game` or leave blank.
3. Select **Public** (the round button).
4. Do **not** check **Add a README file**.
5. Leave **Add .gitignore** and **Choose a license** as **None**.
6. Do not change anything else.

---

## 3.9 — Create the repository

1. Scroll down and click the green **Create repository** button.
2. Wait for the page to load. You will see a “Quick setup” page. The URL will be like `https://github.com/YOUR_USERNAME/star-arena`. Remember **YOUR_USERNAME**.

---

## 3.10 — Get the push commands

1. On that page, find the gray box under **“…or push an existing repository from the command line”**.
2. You will see three lines. The first will look like:
   ```
   git remote add origin https://github.com/YOUR_USERNAME/star-arena.git
   ```
   Replace **YOUR_USERNAME** with your real GitHub username (and `star-arena` with your repo name if different).

---

## 3.11 — Run the first command in Cursor

1. Switch back to Cursor.
2. Click in the terminal. Type the first command (with your username), e.g.:
   ```
   git remote add origin https://github.com/johndoe/star-arena.git
   ```
3. Press **Enter**. No output usually means success.

---

## 3.12 — Run the second command

1. Type:
   ```
   git branch -M main
   ```
2. Press **Enter**. No output is normal.

---

## 3.13 — Run the third command (push)

1. Type:
   ```
   git push -u origin main
   ```
2. Press **Enter**.
3. **If a sign-in window or browser tab opens:** Choose “Sign in with your browser”, log in to GitHub if asked, click **Authorize**. Return to Cursor; the push may already have finished.
4. **If the terminal asks for “Username for 'https://github.com':”:** Type your GitHub **username** and Enter. For **Password**, do **not** use your normal password. Use a **Personal Access Token**:
   - In the browser: GitHub → profile picture (top right) → **Settings** → left sidebar **Developer settings** → **Personal access tokens** → **Tokens (classic)** → **Generate new token (classic)**.
   - Name it (e.g. “Cursor”), check **repo**, click **Generate token**, then **copy** the token (`ghp_...`).
   - In the terminal, paste the token where it asks for “Password” (nothing will show as you paste). Press **Enter**.
5. Wait until you see something like `* [new branch] main -> main`. Then the push is done.

---

## 3.14 — Check that code is on GitHub

1. In the browser, go to `https://github.com/YOUR_USERNAME/star-arena` (use your username).
2. You should see your files (`package.json`, `src`, `index.html`, etc.). Step 3 is done. Continue to Step 4.

---

# STEP 4: Sign up for Vercel and connect GitHub

Do these in order.

---

## 4.1 — Open Vercel

1. In your browser, click the **address bar**.
2. Type:
   ```
   https://vercel.com
   ```
3. Press **Enter**.
4. The Vercel home page will load.

---

## 4.2 — Start sign-up

1. On the **top right**, find the button that says **Sign Up** or **Log in**.
2. Click **Sign Up** (or **Log in** if you already have an account; then you can skip to Step 5).

---

## 4.3 — Choose GitHub

1. You will see options such as **Continue with GitHub**, **Continue with GitLab**, **Continue with Bitbucket**, **Continue with Email**.
2. Click **Continue with GitHub** (the first one, often with the GitHub logo).

---

## 4.4 — Authorize Vercel (first time)

1. You may be sent to GitHub. A page will say something like **Authorize Vercel** or **Authorize vercel-dev**.
2. If you are asked to **sign in to GitHub**, enter your GitHub username and password (or sign in with browser) and continue.
3. You may see a list of permissions (e.g. “Vercel wants to access your account”). Click **Authorize Vercel** (or **Authorize**).
4. You will be redirected back to Vercel.

---

## 4.5 — Confirm you are on the dashboard

1. You should land on a Vercel page that says something like **Welcome to Vercel** or shows **Dashboard** or **Projects**.
2. Your GitHub account is now connected to Vercel. Step 4 is done. Continue to Step 5.

---

# STEP 5: Deploy the project on Vercel

Do these in order.

---

## 5.1 — Start adding a new project

1. On the Vercel dashboard, find the button that says **Add New...** or **New Project** or has a **+** and “New”.
   - It is often in the **top right**, or in the **middle** of the page.
2. Click **Add New...** (or the equivalent).
3. A dropdown or menu will appear with options like **Project**, **Team**, **Storage**.

---

## 5.2 — Choose Project

1. In that menu, click **Project** (not Team, not Storage).
2. You will be taken to a page titled **Import Git Repository** or **Create a New Project**.

---

## 5.3 — Find and import your repo

1. You will see a section **Import Git Repository** or **From Git Repository**.
2. Under it there may be tabs: **GitHub**, **GitLab**, **Bitbucket**. Make sure **GitHub** is selected.
3. You will see a list of repositories. Find **star-arena** (or the name you used in Step 3).
4. Next to **star-arena**, there will be a button that says **Import** (or **Import Project**). Click **Import** once.
5. Wait for the next page to load. You will see **Configure Project** or **Import Project** with several settings.

---

## 5.4 — Set Project Name

1. Find the field **Project Name** (usually at the top).
2. It may already show `star-arena`. You can leave it or change it (this will be part of your URL, e.g. `star-arena-xxx.vercel.app`).
3. Do not change **Root Directory**; leave it **empty** or **./**.

---

## 5.5 — Set build and output (important)

1. Scroll to **Build and Output Settings** (or **Framework** / **Build Command**).
2. If you see **Override** next to “Build and Output Settings”, click **Override** so the fields become editable.
3. Set these exactly:
   - **Build Command:**  
     Click the box and type:
     ```
     npm run build:web
     ```
   - **Output Directory:**  
     Click the box and type:
     ```
     dist-web
     ```
   - **Install Command** (if shown):  
     You can leave it empty or set to:
     ```
     npm install
     ```
4. If **Framework Preset** is a dropdown, you can set it to **Vite** (optional; Vercel may detect it). If there is no dropdown, leave as is.

---

## 5.6 — Do not add environment variables

1. If you see **Environment Variables** or **Add Environment Variable**, leave it **empty**. Do not add any variables for this project.
2. Scroll down to find the main action button.

---

## 5.7 — Deploy

1. Find the blue button that says **Deploy** (or **Deploy Project**).
2. Click **Deploy** once.
3. Do not close the tab. You will see a **Building** or **Deploying** screen with a log of commands.

---

## 5.8 — Wait for the build

1. Wait **1 to 3 minutes**. The log will show lines like “Installing dependencies”, “Building”, “Uploading”.
2. If you see a **red** error line, read it. Often it means **Build Command** or **Output Directory** is wrong — go back to 5.5 and set **Build Command** to `npm run build:web` and **Output Directory** to `dist-web`, then try **Redeploy** (or add the project again from 5.1).
3. When the build succeeds, the page will change to **Congratulations** or **Ready** and show a link.

---

## 5.9 — Get your live link

1. You will see a line like **Your project has been deployed** or **Visit**.
2. There will be a **link** (e.g. `https://star-arena-abc123.vercel.app`). Click the **copy** icon next to it (or select the link and copy with Ctrl+C). This is your **public game link**.
3. Click the link (or the **Visit** button) to open it in a new tab. You should see 星环竞技场 (login or start screen). Step 5 is done. Continue to Step 6.

---

# STEP 6: Share your site

Do these in order.

---

## 6.1 — Send the link to others

1. Paste the link you copied (e.g. `https://star-arena-xxxx.vercel.app`) into a message, email, or social media post.
2. Anyone who opens this link in a browser can play the game. No install needed.

---

## 6.2 — (Optional) Custom domain

1. In Vercel, open your **project** (click the project name from the dashboard).
2. Click **Settings** (top menu or left sidebar).
3. Click **Domains** in the left sidebar.
4. Under **Add**, type your own domain (e.g. `starena.com`) and follow the instructions Vercel shows (add the DNS records they give you at your domain provider). After DNS updates, your site will be available at that domain.

---

## 6.3 — (Optional) Update the site after you change code

1. In Cursor, edit your code and save.
2. Open the terminal in your project folder (Terminal → New Terminal).
3. Run these three commands, one after the other:
   ```
   git add .
   ```
   ```
   git commit -m "Update game"
   ```
   ```
   git push
   ```
4. Vercel will automatically build and deploy. In 1–2 minutes your live link will show the changes. You can see build status in the Vercel project page.

---

# Quick reference — All commands in order

**In Cursor terminal (Step 3):**
```
git init
git add .
git commit -m "Star Arena game - initial commit"
```
(Then create the repo on GitHub and run:)
```
git remote add origin https://github.com/YOUR_USERNAME/star-arena.git
git branch -M main
git push -u origin main
```

**On Vercel (Step 5):**  
- Build Command: `npm run build:web`  
- Output Directory: `dist-web`

**To update later (Step 6.3):**
```
git add .
git commit -m "Update game"
git push
```

---

End of every-step guide. Do Step 1 → Step 2 → Step 3 → Step 4 → Step 5 → Step 6 in order.
