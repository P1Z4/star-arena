# Complete Step-by-Step: Deploy 星环竞技场 to Vercel

Every action is listed. Do them in order.

---

## Part A: Install Git (if needed)

**A1.** Open your browser and go to:  
`https://git-scm.com/downloads`

**A2.** Click the big **"Click here to download"** button for Windows (or pick your OS).

**A3.** Run the downloaded file (e.g. `Git-2.43.0-64-bit.exe`).

**A4.** In the installer:
- Click **Next** on the first screen.
- Keep the default install location. Click **Next**.
- Keep default components. Click **Next**.
- Keep "Git from the command line and also from 3rd-party software" selected. Click **Next**.
- Keep the rest as default, click **Next** until you see **Install**, then click **Install**.
- When it says "Completed", click **Finish**.

**A5.** Close any open terminal or Cursor/VS Code windows, then open them again so Git is recognized.

---

## Part B: Create a GitHub account

**B1.** In your browser go to:  
`https://github.com`

**B2.** Click the green **Sign up** button (top right).

**B3.** Enter:
- **Email**: your real email
- **Password**: choose a password (they will show requirements)
- **Username**: e.g. `johndoe` (this will be in your repo URL)
- Solve the "Verify your account" puzzle if shown.

**B4.** Click **Create account**.

**B5.** Confirm your email if GitHub asks (check inbox and click the link).

**B6.** You should land on the GitHub home page (dashboard). You are now logged in. Keep this tab open.

---

## Part C: Put your project on GitHub

**C1.** Open your project folder in Cursor (or VS Code):  
- File → Open Folder → select the folder that contains your game (e.g. `E:\AI`).  
- The folder should contain `package.json`, `src`, `index.html`, etc.

**C2.** Open the terminal inside Cursor/VS Code:  
- Menu: **Terminal** → **New Terminal**  
- Or press **Ctrl+`** (backtick).  
- The terminal should show something like `E:\AI>` or `PS E:\AI>`.

**C3.** Type this and press **Enter**:
```
git init
```
- You should see: `Initialized empty Git repository in E:/AI/.git/` (path may differ).

**C4.** Type and press **Enter**:
```
git add .
```
- Nothing may appear; that’s normal.

**C5.** Type and press **Enter**:
```
git commit -m "Star Arena game - initial commit"
```
- You should see a line like `XX files changed, YYYY insertions`.

**C6.** In your browser, go to GitHub (you should still be logged in).

**C7.** Click the **+** icon (top right, next to your profile picture).  
- A small menu opens.

**C8.** Click **New repository** in that menu.

**C9.** On the "Create a new repository" page, fill in exactly:
- **Repository name**: type `star-arena` (or any name, e.g. `my-card-game`). Remember this name.
- **Description** (optional): e.g. `Star Arena card game`.
- Select **Public** (the round button).
- Do **NOT** check "Add a README file".
- Do **NOT** add .gitignore or license.
- Leave everything else as is.

**C10.** Click the green **Create repository** button at the bottom.

**C11.** You will see a page titled "Quick setup" with a box that says either:
- "…or push an existing repository from the command line"  
Under it you see three lines of commands. They look like:
```
git remote add origin https://github.com/YOUR_USERNAME/star-arena.git
git branch -M main
git push -u origin main
```
- Replace **YOUR_USERNAME** with your real GitHub username (from the URL or top right).  
- Example: if your username is `johndoe`, the first line is:  
  `git remote add origin https://github.com/johndoe/star-arena.git`

**C12.** In Cursor, in the terminal (same folder as before), type the **first** command and press **Enter** (use your own username and repo name):
```
git remote add origin https://github.com/YOUR_USERNAME/star-arena.git
```
- Example:  
  `git remote add origin https://github.com/johndoe/star-arena.git`  
- No output usually means success.

**C13.** Type the **second** command and press **Enter**:
```
git branch -M main
```
- No output is normal.

**C14.** Type the **third** command and press **Enter**:
```
git push -u origin main
```

**C15.** If a window or prompt asks you to sign in to GitHub:
- Choose **Sign in with your browser** (or similar).  
- A browser tab will open; log in to GitHub if asked and authorize.  
- Return to the terminal.  
- If it asks for username: type your GitHub **username** and Enter.  
- If it asks for password: use a **Personal Access Token**, not your normal password.  
  - To create one: GitHub → your profile (top right) → **Settings** → **Developer settings** (left) → **Personal access tokens** → **Tokens (classic)** → **Generate new token**. Give it a name, check **repo**, generate, then copy the token and paste it where the terminal asks for "password".

**C16.** Wait until the terminal shows something like:
```
Enumerating objects: 50, done.
Counting objects: 100% (50/50), done.
...
To https://github.com/YOUR_USERNAME/star-arena.git
 * [new branch]      main -> main
```

**C17.** In the browser, go to your repo page:  
`https://github.com/YOUR_USERNAME/star-arena`  
(use your username and repo name).  
- You should see your files (e.g. `package.json`, `src`, `index.html`).  
- Your code is now on GitHub.

---

## Part D: Sign up for Vercel and connect GitHub

**D1.** In your browser go to:  
`https://vercel.com`

**D2.** Click **Sign Up** (top right).

**D3.** You will see options like "Continue with GitHub", "Continue with GitLab", etc.  
- Click **Continue with GitHub**.

**D4.** If asked to authorize Vercel:
- Click **Authorize Vercel** (or **Authorize vercel-dev**).  
- You may be asked to enter your GitHub password or confirm; do that.

**D5.** You should land on the Vercel dashboard (e.g. "Welcome to Vercel" or a list of projects).  
- You are now signed in to Vercel with GitHub.

---

## Part E: Deploy the project on Vercel

**E1.** On the Vercel dashboard, find and click the **Add New...** button (it may be a dropdown).  
- It is often top right, or in the middle with "Add New..." or "+ New Project".

**E2.** In the menu that appears, click **Project** (not "Team" or "Storage").

**E3.** You will see "Import Git Repository".  
- Under "From Git Repository" you should see a list that includes your GitHub account and repos.  
- Find **star-arena** (or whatever you named the repo in Part C).  
- Next to it, click **Import**.

**E4.** You will see "Configure Project" with several fields:

- **Project Name**: Leave as is (e.g. `star-arena`) or type a name you want in the URL.
- **Framework Preset**: If you see a dropdown, select **Vite**. If there is no dropdown or it says "Other", leave it.
- **Root Directory**: Leave **empty** (default).
- **Build and Output Settings** – click **Override** if you see it, then set:
  - **Build Command**: type exactly:  
    `npm run build:web`
  - **Output Directory**: type exactly:  
    `dist-web`
  - **Install Command**: can leave empty or set to:  
    `npm install`

(If your project has a `vercel.json` with these values, Vercel might already show them; if so, just confirm they are exactly as above.)

**E5.** Do **not** add Environment Variables unless you need them. Leave the list empty.

**E6.** Scroll down and click the blue **Deploy** button.

**E7.** You will see a screen "Building" or "Deploying" with a log.  
- Wait 1–3 minutes.  
- Do not close the tab.

**E8.** When the build finishes successfully you will see:
- **Congratulations** (or similar), and  
- A line like **"Your project has been deployed"** or **"Visit"** with a link.

**E9.** The link looks like:  
`https://star-arena-xxxx.vercel.app`  
(or your project name + random letters).  
- **Copy this link** (click the copy icon or select and copy).  
- This is the **public website** of your game.

**E10.** Click the link (or the **Visit** button) to open it in a new tab.  
- You should see 星环竞技场 (login or start screen).  
- Anyone you send this link to can open and play the game.

---

## Part F: Share your site

**F1.** Send the link (e.g. `https://star-arena-xxxx.vercel.app`) to anyone:  
- By message, email, or social media.  
- They open it in a browser; no install needed.

**F2.** To get a shorter or custom URL later:  
- In Vercel, open your project → **Settings** → **Domains** and add a custom domain if you have one.

---

## What you did (summary)

1. Installed Git.  
2. Created a GitHub account.  
3. Turned your project into a Git repo (`git init`), added all files (`git add .`), made a commit (`git commit`), created a repo on GitHub, and pushed the code (`git remote add origin ...`, `git push`).  
4. Signed up for Vercel with GitHub.  
5. Imported the GitHub repo into Vercel, set **Build Command** to `npm run build:web` and **Output Directory** to `dist-web`, then clicked **Deploy**.  
6. Used the link Vercel gave you as your public game website.

---

## Updating the site after you change code

**1.** Edit your code in Cursor as usual and save.

**2.** In the terminal (in your project folder), run:
```
git add .
```
then:
```
git commit -m "Update game"
```
then:
```
git push
```

**3.** Vercel will automatically build and deploy. In 1–2 minutes your live site will show the changes. You can see builds under your project on vercel.com.

---

## If something goes wrong

| What you see | What to do |
|--------------|------------|
| `git` not found in terminal | Install Git (Part A) and restart the terminal/Cursor. |
| GitHub asks for password and rejects it | Use a Personal Access Token instead of password (see C15). |
| Repo not in Vercel’s list | Make sure the GitHub repo is **Public** and you clicked **Import** for the right repo. |
| Vercel build fails | On the build log, check the red error. Set **Build Command** to `npm run build:web` and **Output Directory** to `dist-web` (Part E4), then redeploy. |
| Site opens but page is blank | Wait for the deployment to finish (status "Ready"). Clear browser cache or try another browser. |

---

End of step-by-step guide. Every action above is intended to be done in order.
