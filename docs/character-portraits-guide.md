# Step-by-Step Guide: Adding Character Profile Pictures

This guide explains how to add profile/portrait images for the 20 playable characters so they appear on the **Character Select** screen when a player clicks a role.

---

## Step 1: Locate the portraits folder

In your project folder (`e:\AI`), open or create this folder:

```
e:\AI\public\role-portraits\
```

- **Vite** serves everything inside `public/` at the site root.
- So a file `public/role-portraits/role_flame_assassin.png` will be available at `/role-portraits/role_flame_assassin.png`.

---

## Step 2: Prepare your images

- **Format:** PNG (or JPG; the app uses `.png` in the path—see Step 4 if you use JPG).
- **Size:** 200×200 px or larger (e.g. 256×256, 400×400). The UI shows them in a 120×120 px box and will scale.
- **Content:** Character portrait / face / bust. Clear, readable face works best.

You can draw them, use AI image tools, or use free/paid asset packs.

---

## Step 3: Name each file exactly by role ID

Each character has a unique **role id**. The file name must be:

**`{role_id}.png`**

Example: the Flame Assassin has id `role_flame_assassin`, so the file must be named:

**`role_flame_assassin.png`**

### Full list of 20 role IDs (file names)

| # | File name | Character name |
|---|-----------|-----------------|
| 1 | `role_flame_assassin.png` | Flame Assassin |
| 2 | `role_iron_guardian.png` | Iron Guardian |
| 3 | `role_shadow_mage.png` | Shadow Mage |
| 4 | `role_light_priest.png` | Light Priest |
| 5 | `role_storm_archer.png` | Storm Archer |
| 6 | `role_frost_witch.png` | Frost Witch |
| 7 | `role_earth_warden.png` | Earth Warden |
| 8 | `role_blood_berserker.png` | Blood Berserker |
| 9 | `role_time_trickster.png` | Time Trickster |
| 10 | `role_poison_alchemist.png` | Poison Alchemist |
| 11 | `role_wind_dancer.png` | Wind Dancer |
| 12 | `role_thunder_monk.png` | Thunder Monk |
| 13 | `role_necromancer.png` | Necromancer |
| 14 | `role_beast_tamer.png` | Beast Tamer |
| 15 | `role_illusionist.png` | Illusionist |
| 16 | `role_blade_dancer.png` | Blade Dancer |
| 17 | `role_runesmith.png` | Runesmith |
| 18 | `role_sun_paladin.png` | Sun Paladin |
| 19 | `role_void_hunter.png` | Void Hunter |
| 20 | `role_plague_doctor.png` | Plague Doctor |

---

## Step 4: Put the files in the folder

1. Save (or copy) each image into:

   **`e:\AI\public\role-portraits\`**

2. Ensure the file name matches the table above (e.g. `role_flame_assassin.png`).

3. If you use **JPG** instead of PNG:
   - Either rename to `.png` if the image is actually JPG (some systems allow this), or
   - Change the app to use `.jpg`: in `src/web/App.tsx`, find  
     `const portraitSrc = \`/role-portraits/${role.id}.png\`;`  
     and change to  
     `const portraitSrc = \`/role-portraits/${role.id}.jpg\`;`  
     (and use `.jpg` file names).

---

## Step 5: Run the app and check

1. From the project root:

   ```bash
   cd e:\AI
   npm run dev:web
   ```

2. Open **http://localhost:5173**.

3. Click **个人对决** or **团队对决** to open Character Select.

4. Click any character:
   - If the image for that role exists and is named correctly, you’ll see the portrait in the detail panel.
   - If the image is missing or the name is wrong, you’ll see the fallback (circle with the first letter of the name).

---

## Step 6: After adding or changing images

- **Development:** Just add or replace files in `public/role-portraits/`. Refresh the browser (or rely on hot reload).
- **Production build:** Run `npm run build:web`. The contents of `public/` are copied into `dist-web/`, so your portraits will be included. Redeploy `dist-web` to your website.

---

## Quick checklist

- [ ] Folder exists: `e:\AI\public\role-portraits\`
- [ ] Each image is named exactly `{role_id}.png` (e.g. `role_flame_assassin.png`)
- [ ] No typos (e.g. `role_flame_assasin.png` will not work)
- [ ] Run `npm run dev:web` and test on Character Select

If a portrait still doesn’t show, double-check the file name against the list in Step 3 and that the file is inside `public/role-portraits/`.
