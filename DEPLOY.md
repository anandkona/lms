# Deploying Agnes CRT & LMS

The project has three parts, and each goes where it runs best:

| Part | What it is | Where | Cost |
|---|---|---|---|
| Website | React app (`lms-frontend`) | **Vercel** | free |
| API | PHP 8.3 (`app`, `public`, `routes`) | **Render** (Docker) | free trial, about $7/month for always-on |
| Database | PostgreSQL | **Neon** (already in use) | free tier |
| E-mail | Invitations, password-reset codes | **Brevo** (already set up) | free, 300 mails a day |

The website calls `/api/...` on its own address. Vercel forwards those calls to the API (see `lms-frontend/vercel.json`), so the browser only ever talks to one address and the sign-in cookie just works.

## 0. Before you go live (10 minutes)
1. **Change the test passwords.** The demo accounts (superadmin@agnes.com, collegeadmin@agnes.edu, hod@agnes.edu, faculty@agnes.edu, student@agnes.edu) use the password `Admin@123`. On the sign-in page use **Forgot password?** for each one, or sign in and change it under My Profile. Delete accounts you do not need.
2. **Use a new Neon database or a new password** if the current connection string was ever shared in chat, e-mail or screenshots. In Neon: Dashboard → your project → Roles → reset password, then copy the new connection string.
3. **Create a new Brevo API key** for production (Brevo → SMTP & API → API keys) and verify your sender address (Senders, Domains & Dedicated IPs). A sender on your own domain is delivered much more reliably than a Gmail address.
4. Run the database migrations on the production database once (`database/migrations/*_pgsql.sql`, in number order) if it is a new database. Your current Neon database already has them.

## 1. Push the code to GitHub
```bash
cd "E:\AGNES LMS"
git remote add agnes https://github.com/manohargujjuru-dot/Agnes-CRT-LMS.git
git add -A
git commit -m "Agnes CRT & LMS"
git push -u agnes HEAD:main
```
`.env` (your secrets) is listed in `.gitignore` and is never uploaded. Check on GitHub that no `.env` file is there.

## 2. Deploy the API on Render
1. https://render.com → sign up with GitHub → **New → Blueprint** → choose the `Agnes-CRT-LMS` repository. Render reads `render.yaml` and builds the `Dockerfile`.
2. When it asks for the secret values, fill in:
   - `DATABASE_URL` : the Neon connection string (`postgresql://USER:PASSWORD@HOST/DB?sslmode=require`)
   - `FRONTEND_URL` : your Vercel address, for example `https://agnes-lms.vercel.app` (you get it in step 3; you can edit it afterwards)
   - `APP_URL` : the Render address of the API
   - `DEFAULT_USER_PASSWORD` : a long random first password for staff created without e-mail
   - `BREVO_API_KEY`, `MAIL_FROM`, `MAIL_FROM_NAME`
3. Wait for **Live**. Open `https://YOUR-API.onrender.com/api/auth/csrf`. You should see `{"ok":true,"csrf_token":"..."}`.
4. Note: on the free plan the API sleeps after 15 minutes without visitors (the first request then takes about 30 seconds), and uploaded lesson files are lost whenever you redeploy. For real use choose the paid plan and add a **Disk** (Render → your service → Disks, mount path `/var/www/html/storage`).

## 3. Deploy the website on Vercel
1. Open `lms-frontend/vercel.json` and replace `YOUR-API-NAME.onrender.com` with your real Render address. Commit and push.
2. https://vercel.com → **Add New → Project** → import `Agnes-CRT-LMS`.
3. Set **Root Directory** to `lms-frontend`. Framework: Vite (detected). Build command `npm run build`, output `dist`.
4. Environment variables: none are required (the site talks to the API by default). Do not set `VITE_DATA_MODE=demo`.
5. **Deploy**. Open the Vercel address and sign in.
6. Go back to Render and set `FRONTEND_URL` to this Vercel address, then redeploy the API once (invitation e-mails use it for the Activate link).

## 4. Your own domain (optional)
- Vercel → Project → Settings → Domains → add `lms.yourcollege.edu`, then add the DNS record Vercel shows.
- Update `FRONTEND_URL` on Render to the new address.
- In Brevo, authenticate the domain (adds SPF and DKIM records) so reset codes do not land in spam.

## 5. After deployment: check this list
- Sign-in works for each role; the page does not show the demo account buttons.
- Forgot password sends an e-mail and the code works.
- Add a student, then press **Send activation email**; the link opens the Activate page on your real address.
- Upload a PDF lesson (needs the Render Disk to survive redeploys).
- Super Admin → Platform Settings → Backups: make a backup; also turn on Neon's point-in-time restore.

## Updating later
Push to GitHub. Vercel and Render redeploy by themselves.

## Other places that work
- **Railway** or **Fly.io** for the API: same `Dockerfile`, same environment variables.
- **A VPS (DigitalOcean, Hetzner, AWS Lightsail)**: install PHP 8.3 with `pdo_pgsql` and `curl`, Apache or Nginx pointing at `public/`, put the variables in `.env`, and serve `lms-frontend/dist` from the same server with `/api` routed to PHP. One server, no Vercel needed.
- **Shared PHP hosting (Hostinger and similar)**: works if it offers PHP 8.3 and the `pdo_pgsql` extension. Upload `app config database public routes`, point the domain at `public/`, and upload the built `dist` folder as the website.
