# Deploy guide: GitHub + Netlify + Supabase (about 45 minutes)

You need free accounts at github.com, netlify.com and supabase.com.

## Part 1. Prepare the files
1. Unzip `portfolio.zip`. Everything inside the `portfolio` folder goes to GitHub (you will not edit the social links in code any more; you will edit them from your Workspace, see Part 7).
2. Make your logo images (once): open `logo-maker.html` in Chrome (double-click it, or use your Netlify address + `/logo-maker.html` after deploying). Click each **Download** button. Replace the files `icon-512.png`, `icon-192.png`, `apple-touch-icon.png`, `favicon-32.png` in the folder with the downloaded ones. `logo.png` is your transparent logo file for any other use.

## Part 2. GitHub
1. github.com -> **+** -> **New repository**. Name it `portfolio`. Do not tick "Add a README". Create it.
2. Click **uploading an existing file**. Select ALL files inside the unzipped folder (not the folder itself) and drag them in. `index.html` must be at the top level. Click **Commit changes**.
3. Using an older repo? Delete its old files first (especially `app.js`, `icon.svg` and the `images` folder). A fresh repo is easier.

## Part 3. Netlify
1. app.netlify.com -> **Add new site** -> **Import an existing project** -> **GitHub**, authorise, choose the repo.
2. Leave **Build command** empty and set **Publish directory** to `.` (or blank). Click **Deploy**.
3. **Site configuration -> Change site name**, e.g. `chiraglakhera`. Your address is `https://chiraglakhera.netlify.app`. Note it.

## Part 4. Supabase
1. supabase.com -> **New project**. Save the database password, wait about 2 minutes.
2. **SQL Editor -> New query**, paste the whole of `supabase.sql`, click **Run**. It is safe to run again later, and you must run it again whenever you replace `supabase.sql` with a newer one (this version adds the private Board table).
3. **Authentication -> Sign In / Providers -> Email**: Email on, **Allow new users to sign up** ON, **Confirm email** ON.
4. **Authentication -> URL Configuration**: **Site URL** = your Netlify address. Add `https://YOURSITE.netlify.app/**` to **Redirect URLs**.
5. **Project Settings -> API Keys**: copy the **Project URL**; on **Legacy API keys** copy the **anon** key (starts `eyJ`). Never the `service_role` key.

## Part 5. Connect the site
1. GitHub -> `config.js` -> pencil icon -> paste the URL and anon key between the quotes -> **Commit changes**.
2. Wait for Netlify **Deploys** to show **Published**.

## Part 6. Make yourself the owner
1. Open `https://YOURSITE.netlify.app/workspace.html` -> **Create an account** with `chiraglakhera3@gmail.com` and a strong unique password (10+ characters, never `12345678`).
2. Click the link in the confirmation email (check spam). Supabase's built-in email only sends a few per hour; wait, or add your own SMTP under **Authentication -> SMTP**.
3. In the Supabase **SQL Editor** run only this line:
   `insert into public.site_admins (user_id) select id from auth.users where email = 'chiraglakhera3@gmail.com' on conflict do nothing;`
4. Sign out and in again in the workspace. Four extra tabs appear for you only: **Portfolio, Pinboard, Site text, Users**.

## Part 7. Fill in the site (all from the Workspace, no code)
- **Site text**: change the hero line, tunnel phrases, "I'm Chirag Lakhera..." statement, your email, and your GitHub / LinkedIn / X / Instagram links.
- **Portfolio**: headline, bio, and projects with a cover image and an optional link. Visitors see large sharp-cornered images; clicking one opens it full size, with a **Visit project** button when there is a link.
- **Pinboard**: add links and apps (YouTube, Netflix, Instagram...), a YouTube video, your own uploaded video or image, notes. Drag by the top bar, resize from the corner. You can also open any note, link or file in the workspace and press **Pin to board**. Everything on the Pinboard is PUBLIC.

## Part 8. Test
- Homepage: loading screen (the site opens on its own; sound starts after your first click or key press), scroll the tunnel, hover the frosted glass objects.
- `/portfolio.html` and `/pinboard.html` in a private window show your content.
- Workspace: add a contact (mark Emergency), a pinned note, a link, upload a file (tiles show thumbnails only; open one to see its name and details, pin it, bin it). Check **Bin** restores and deletes forever. Edit a note.
- Settings: enter another name; the top of the workspace reads "Workspace for ...". Leave it empty to get the default back.
- Create a second test account in a private window: it must not show the admin tabs and must not see your data.
- Phone: open the workspace address, browser menu -> **Add to Home Screen**.

## Part 9. Finish
- Add a link to your Netlify address on chirag.code.blog (free WordPress can't redirect).
- Optional: custom domain (Netlify -> Domain management), multi-factor authentication on Supabase and GitHub, turn sign-ups off in Supabase if you don't want other accounts.

## Passwords
This site never stores or shows anyone's password, including yours. Supabase keeps only a one-way scrambled version. The Users tab shows names, emails and dates, and can send a reset email. Don't ask people to send you passwords, and don't store passwords, bank details or ID numbers in the workspace.

## Updating later
Edit files on GitHub (pencil icon) or upload new versions; Netlify redeploys in about a minute. Workspace content, portfolio, pinboard and site text are edited in the Workspace and need no redeploy.

## Troubleshooting
- **No 3D / plain page:** turn on hardware acceleration, or try Chrome. The site falls back to a simple page without WebGL.
- **No sound:** browsers only allow audio after a click, tap or key press. Click anywhere once, or press the Sound button in the header.
- **"Not connected yet":** `config.js` is empty or not deployed. Hard refresh (Ctrl+Shift+R).
- **"Invalid API key":** use the legacy `anon` key (starts `eyJ`).
- **"Failed to fetch":** wrong Project URL, or the free project is paused (open the dashboard to restore it).
- **No admin tabs:** the account must exist first; run the owner line again, then sign out and in.
- **Pin to board / upload fails:** run the latest `supabase.sql` (it creates the public `pinboard` storage bucket).
- **Changes not showing:** wait for Netlify **Published**, then hard refresh.

## What is new in this version (all edited from your Workspace, no code changes)
- **Site content tab** (owner only): the four showcase slots above "See the portfolio", the hero line, tunnel phrases, statement, email and social links.
- **Look & sound tab** (owner only): accent colour and background colour for the whole site (changes preview live, press Save to keep them for everyone), plus uploading your own site music or going back to the default.
- **Music button** in the header mutes only the ambient music. Click sounds, hover ticks and glass chimes always stay on. Browsers need one click, tap or key press before any sound can play.
- **Board tab** (every account): a private canvas only that person can see. Use "To my board" on notes, links and files, or add links, YouTube videos, images and videos directly.
- **Public pinboard tab** (owner only): the same editor for the public Pinboard page.
- The workspace now fits one screen: the menu and the content scroll separately.

## This update
- **Smoky background in the tunnel:** the homepage starts calm, the smoke flows in as you fly through the tunnel, then settles again.
- **Four showcase cards** above "See the portfolio": edit each card's image, title, description, tag and link in the Workspace under **Site content**. Upload the images first, then press **Save text changes**.
- **Prefer GitHub?** The starting text of every card lives in `texts.js`. Edit it on GitHub and Netlify redeploys. Anything saved in the Workspace overrides it.
- **Login screen fixed:** it used to stay behind the workspace after signing in because of a styling bug. It now disappears when you are signed in and comes back after you sign out.
- Run the latest `supabase.sql` again (safe to re-run) before using the Board tab or the music upload.

## Updating the site later
**Needs NO redeploy (live as soon as you save, visitors just refresh):** everything in the Workspace, namely Site content (texts, the four showcase cards and their images, email, social links), Look & sound (accent and background colours, smoky background option, site music), Portfolio, Public pinboard, and all your contacts, files, links, notes and Board.

**Needs an upload (Netlify then redeploys by itself in about a minute):** a new version of the website files. On GitHub open your repo -> **Add file -> Upload files**, drag in only the files that changed (same names replace the old ones) -> **Commit changes**. Wait for **Published** in Netlify Deploys, then hard refresh (Ctrl+Shift+R). If you did not connect GitHub, drag the whole unzipped folder onto Netlify -> Deploys instead. Run `supabase.sql` again only when a new one comes with an update.

## Version with Pages, Backup and Spotify
**Upload these files to GitHub (same names replace the old ones):** `index.html`, `views.js` (new), `style.css`, `site.js`, `audio.js`, `portfolio.html`, `pinboard.html`, `workspace.html`, `workspace.js`. **Then run the new `supabase.sql` in Supabase** (SQL Editor, paste all, Run; safe to re-run). It adds the Pages table and the backup/restore functions.

- **One site, music keeps playing:** Portfolio, Pinboard and your extra pages now open inside the homepage (addresses look like `yoursite/#/portfolio`), so music does not restart when visitors move around. The old `portfolio.html` and `pinboard.html` forward there automatically. The Workspace is still its own tab.
- **Vinyl disk (top of the site):** a small spinning disk shows when music plays. Click it to play or pause. Without Spotify it controls your site music. With a Spotify link it plays Spotify and a small arrow opens the player. Set the link in the Workspace under **Look & sound -> Spotify**. Visitors signed in to Spotify in their browser hear full songs; everyone else hears 30-second previews. Browsers never let music start by itself, so it starts when someone clicks the disk.
- **Pages tab (owner only):** write a title and text, pick a web address, tick Published and Show in the menu. Text format: blank line = new paragraph; `# Heading`; `![description](image-link)`; `[words](link)`; `button: Label | link`; `youtube: video-link`. The page opens at `yoursite/#/p/web-address`.
- **Backup tab (owner only):** Create backup downloads one encrypted file (AES, protected by a passphrase you choose) with every account's contacts, notes, links, pins and board, plus your portfolio, pinboard, site text and pages. Uploaded files themselves are not inside it. Free Supabase projects have no automatic backups, so do this regularly and keep the file and passphrase safe. **Restore** merges a backup into the current data: same IDs are overwritten, nothing is deleted. Accounts are matched by email, so each person must sign up again with the same email first. Passwords are never in a backup.
- The sign-up screen now tells people the owner keeps backups of site data. Please keep that wording.

## Full backup with files
**Upload `workspace.html`, `workspace.js` and `DEPLOY.md`, then run the new `supabase.sql` in Supabase again** (it adds the owner access to uploaded files and updates the restore function). In the Workspace open **Backup**, keep **Include uploaded files** ticked, choose a passphrase and press **Create backup**. You get one encrypted `.bak` file containing all data plus every file (each account's uploads and bin, pinboard media, portfolio images, site music). Large collections take a while; keep the tab open. To restore, open **Backup -> Restore**, pick the `.bak` file and enter the passphrase. Old backups made before this version (`.json`) still restore, but they contain no files.
Restoring into a **new Supabase project** also works: run `supabase.sql`, put the new project's URL and key in `config.js`, make yourself the owner again, ask people to sign up again with the same emails, then restore. Links to pictures and music inside the backup are rewritten to the new project automatically.

## Tasks, timeline and task board
**Upload `workspace.html`, `workspace.js`, `workspace.css`, `board.js`, `board.css` and `DEPLOY.md`, then run the new `supabase.sql` in Supabase** (it adds the tasks table and includes tasks in backups). Every account gets a **Tasks** tab with three styles you can switch between: **List** (grouped into Overdue, Today, Upcoming, No date, Done), **Board** (a pinboard canvas where tasks are cards you drag anywhere, plus rectangle, rounded or oval areas to group them: moving an area carries the tasks inside it) and **Timeline** (tasks in date order by month, with a Today marker and overdue items in red). Tags are typed as comma separated words; each tag gets its own colour and works as a filter above the list. Deleted tasks go to the Bin.

## Logs
**Upload `workspace.html`, `workspace.js`, `workspace.css` and `DEPLOY.md`, then run the new `supabase.sql` in Supabase** (adds the logs table and includes logs in backups). Every account gets a **Logs** tab: create as many named logs as you like (each with its own colour), pick one, and write entries. Each entry is stamped with the date and time (editable), can have an optional title, and entries are grouped by day with the newest first. **All entries** shows every log together. You can search, edit entries, rename a log, download a log as a text file, and send entries or a whole log to the Bin (restorable).

## Money manager and About tab
**Upload `workspace.html`, `workspace.js`, `workspace.css`, `finance.js` (new), `supabase.sql` and `DEPLOY.md`, then run the new `supabase.sql` in Supabase** (safe to re-run; it adds the money tables, their privacy rules, and an upgraded restore that also brings back money groups). Every account gets a **Money** tab:
- Make a group (a trip, a flat, or just one friend). The creator gets an **invite code**; other workspace users open Money, press **Join with a code** and enter it. People without an account can be added by name, and a new user can claim their name when joining.
- Add expenses and split them equally, by exact amounts, by percentages or by shares; choose who paid. Balances are **green** when you are owed and **red** when you owe. **Suggested payments** settle everyone in the fewest transfers, and **Record payment** logs it. **They owe me / I owe them** is a quick debt with one person. Category totals, history, edit and delete, and CSV export are included.
- Only members of a group can see or change it. The owner's backups include money groups.
The new **About** tab explains every workspace feature; owner-only tools appear in it only for the owner.
