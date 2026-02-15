# Step 3 Only: Put Your Project on GitHub — Every Single Action

Do these in order. Do not skip a line.

---

## 3.1 — Open your project in Cursor

1. Open **Cursor** (double‑click the Cursor icon).
2. In the top menu bar, click **File**.
3. In the dropdown menu, click **Open Folder**.
4. A window will open showing your drives and folders.
5. Go to the drive where your game lives (e.g. **E:**).
6. Open the folder that contains your game project (e.g. **AI**), so the path is something like **E:\AI**.
7. Click the **AI** folder once to select it (do not double‑click into it if that would open a subfolder).
8. Click the **Select Folder** button (bottom right of the window).
9. The left sidebar in Cursor should now show your project files (e.g. `package.json`, `src`, `index.html`, `vercel.json`). You are now “in” your project folder.

---

## 3.2 — Open the terminal

1. In the top menu bar of Cursor, click **Terminal**.
2. In the dropdown, click **New Terminal**.
   - Or press **Ctrl+`** (Control and the backtick key, usually under Esc).
3. A panel will open at the bottom of Cursor with a black or dark window and a line of text.
4. The line should end with something like:
   - `E:\AI>` or
   - `PS E:\AI>`
   That means the terminal is in your project folder. If you see a different folder path, you are in the wrong folder; use **File → Open Folder** again and choose **E:\AI** (or your actual project folder).

---

## 3.3 — Run `git init`

1. Click inside the terminal (so the cursor is blinking there).
2. Type exactly (no extra spaces):
   ```
   git init
   ```
3. Press **Enter**.
4. You should see a line like:
   ```
   Initialized empty Git repository in E:/AI/.git/
   ```
   (The path might show your real path, e.g. `C:/Users/.../AI/.git/`.)
5. If you see that, go to 3.4. If you see `'git' is not recognized...`, install Git first (Part A in the main guide), then close and reopen Cursor and repeat from 3.1.

---

## 3.4 — Run `git add .`

1. In the same terminal, type exactly:
   ```
   git add .
   ```
   (There is a space between `add` and the dot.)
2. Press **Enter**.
3. Usually nothing is printed. That is normal. Go to 3.5.

---

## 3.5 — Run `git commit`

1. In the same terminal, type exactly:
   ```
   git commit -m "Star Arena game - initial commit"
   ```
   (One space after `commit`, then `-m`, then a space, then the quoted message. The quotes are required.)
2. Press **Enter**.
3. You should see lines like:
   ```
   [main (root-commit) abc1234] Star Arena game - initial commit
   XX files changed, YYY insertions(+)
   create mode 100644 package.json
   ...
   ```
   (Numbers and file names will differ.)
4. If you see that, your first commit is done. Go to 3.6.  
   If it says something like "Author identity unknown", type your name and email when asked, or run (replace with your name and email):
   ```
   git config --global user.email "you@example.com"
   git config --global user.name "Your Name"
   ```
   Then run the `git commit` command again (3.5 step 1–2).

---

## 3.6 — Open GitHub in the browser

1. Open your web browser (Chrome, Edge, Firefox, etc.).
2. In the address bar type:
   ```
   https://github.com
   ```
3. Press **Enter**.
4. If you are not logged in, log in (email and password). You should end up on the GitHub home page (dashboard).

---

## 3.7 — Start creating a new repository

1. On GitHub, look at the **top right** of the page.
2. You will see your profile picture (or an icon) and a **+** (plus) button.
3. Click the **+** button (do not click the profile picture).
4. A small dropdown menu will appear with options like:
   - New repository
   - Import repository
   - New codespace
   - ...
5. Click **New repository** (the first option).

---

## 3.8 — Fill in the “Create a new repository” page

You will see a page titled **Create a new repository**.

1. **Owner**  
   - There is a dropdown that usually shows your username. Leave it as is.

2. **Repository name**  
   - Find the text box labeled **Repository name**.
   - Click inside it and delete any text there.
   - Type exactly:
     ```
     star-arena
     ```
   - (Or another name you prefer, e.g. `my-card-game`. Use only letters, numbers, and hyphens. No spaces.)

3. **Description (optional)**  
   - You can leave this empty or type e.g. `Star Arena card game`.

4. **Public / Private**  
   - You will see two round options: **Public** and **Private**.
   - Click **Public** so the round button is filled for Public.

5. **“Add a README file”**  
   - You will see a checkbox: “Add a README file”.
   - Make sure it is **unchecked** (empty). If it has a check, click it once to remove the check.

6. **“Add .gitignore”**  
   - There may be a dropdown “Add .gitignore”. Set it to **None** or leave it as None.

7. **“Choose a license”**  
   - Set to **None** or leave as None.

8. Do not change anything else on this page.

---

## 3.9 — Create the repository

1. Scroll down to the bottom of the same page.
2. Find the green button that says **Create repository**.
3. Click **Create repository** once.
4. Wait for the page to load. You will be taken to a new page that shows your empty (or almost empty) repository. The page title or URL will look like:
   ```
   https://github.com/YOUR_USERNAME/star-arena
   ```
   **YOUR_USERNAME** is your real GitHub username. Remember it; you will use it in the next steps.

---

## 3.10 — Find the “push an existing repository” commands

On this new repo page:

1. You may see a section that says **“…or push an existing repository from the command line”**.
2. Under it there is a gray box with three lines of commands. They look like this (with YOUR_USERNAME and your repo name):
   ```
   git remote add origin https://github.com/YOUR_USERNAME/star-arena.git
   git branch -M main
   git push -u origin main
   ```
3. If you don’t see this box, scroll down a bit; it is usually right below the “Quick setup” or “Create a new repository” block.
4. **Important:** In the first line, replace **YOUR_USERNAME** with your real GitHub username. For example, if your username is `johndoe`, the first line becomes:
   ```
   git remote add origin https://github.com/johndoe/star-arena.git
   ```
   If you used a different repo name (e.g. `my-card-game`), use that instead of `star-arena` in all three lines.

---

## 3.11 — Run the first command in Cursor

1. Switch back to **Cursor** (click the Cursor window).
2. Click inside the **terminal** at the bottom so the cursor is blinking there.
3. Type the **first** command exactly as you wrote it in 3.10 (with your username and repo name). Example:
   ```
   git remote add origin https://github.com/johndoe/star-arena.git
   ```
4. Press **Enter**.
5. Usually nothing is printed. That means it worked. Go to 3.12.  
   If you see “fatal: remote origin already exists”, that’s okay; go to 3.12.

---

## 3.12 — Run the second command

1. In the **same** terminal, type exactly:
   ```
   git branch -M main
   ```
   (Capital M.)
2. Press **Enter**.
3. Usually nothing is printed. Go to 3.13.

---

## 3.13 — Run the third command (push)

1. In the **same** terminal, type exactly (with your username and repo name):
   ```
   git push -u origin main
   ```
2. Press **Enter**.
3. One of these will happen:

   **Option A — A window or browser tab opens asking you to sign in to GitHub**  
   - Choose **“Sign in with your browser”** or similar.  
   - A browser tab will open. Log in to GitHub if asked, then click **Authorize** (or **Authorize Vercel** if it’s for an app).  
   - Return to Cursor. The terminal may have finished; if it says “Everything up-to-date” or shows a list of objects being pushed, you are done with 3.13. Go to 3.14.

   **Option B — Terminal asks for “Username for 'https://github.com':”**  
   - Type your **GitHub username** (not email) and press **Enter**.  
   - If it then asks for **Password**, do **not** type your normal GitHub password. You must use a **Personal Access Token**:
     - In the browser, go to GitHub → click your profile picture (top right) → **Settings**.
     - Left sidebar: click **Developer settings** (near the bottom).
     - Click **Personal access tokens** → **Tokens (classic)**.
     - Click **Generate new token** → **Generate new token (classic)**.
     - Note: type a name (e.g. “Cursor push”), check the **repo** box, scroll down and click **Generate token**.
     - Copy the token (it looks like `ghp_xxxx...`). Paste it in the terminal where it asks for “Password” (you won’t see it as you type). Press **Enter**.
   - The push should then complete. Go to 3.14.

   **Option C — The terminal immediately shows something like:**
   ```
   Enumerating objects: 50, done.
   Counting objects: 100% (50/50), done.
   ...
   To https://github.com/YOUR_USERNAME/star-arena.git
    * [new branch]      main -> main
   ```
   - Then you are done with 3.13. Go to 3.14.

---

## 3.14 — Check that the code is on GitHub

1. In your browser, go to:
   ```
   https://github.com/YOUR_USERNAME/star-arena
   ```
   (Replace YOUR_USERNAME with your real username.)
2. You should see a list of files and folders: e.g. `package.json`, `src`, `index.html`, `vercel.json`, etc.
3. If you see those files, **Step 3 is complete.** Your project is on GitHub. You can now continue with Step 4 (Vercel) in the main guide.

---

## Quick reference — Commands in order (copy exactly, replace YOUR_USERNAME and repo name)

Run these in the terminal in Cursor, one at a time, in this order:

```
git init
```

```
git add .
```

```
git commit -m "Star Arena game - initial commit"
```

(Then create the repo on GitHub as in 3.7–3.9, then run:)

```
git remote add origin https://github.com/YOUR_USERNAME/star-arena.git
```

```
git branch -M main
```

```
git push -u origin main
```

---

End of Step 3 detailed instructions.
