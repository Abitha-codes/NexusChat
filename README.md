# ✦ Nexus Chat — Full Stack Real-Time Chat App

A production-ready MERN stack chat application with real-time messaging, voice messages, file sharing, dark/light mode, and more.

---

## 📁 Project Structure

```
nexus-chat/
├── backend/          ← Node.js + Express + Socket.IO
└── frontend/         ← React + Vite
```

---

# 🚀 STEP-BY-STEP SETUP GUIDE

---

## STEP 1 — Prerequisites (Install These First)

Install the following on your machine before anything else:

| Tool | Download Link | Why |
|------|--------------|-----|
| Node.js (v18+) | https://nodejs.org | Runs backend + frontend tools |
| Git | https://git-scm.com | Version control |
| VS Code | https://code.visualstudio.com | Code editor |
| MongoDB Compass (optional) | https://www.mongodb.com/products/compass | View your database visually |

**Verify installations** by opening a terminal and running:
```bash
node -v      # Should print v18.x.x or higher
npm -v       # Should print 9.x.x or higher
git --version
```

---

## STEP 2 — Open Project in VS Code

1. Open **VS Code**
2. Go to **File → Open Folder**
3. Select the `nexus-chat` folder
4. Open the integrated terminal: **View → Terminal** (or `Ctrl + ~`)

You should see the project structure in the left sidebar.

---

## STEP 3 — Set Up Third-Party Accounts

You need 3 free accounts. Set these up before continuing.

### 3A — MongoDB Atlas (Free Database)

1. Go to https://www.mongodb.com/atlas
2. Click **"Try Free"** → create an account
3. Create a **free M0 cluster** (choose any region)
4. Click **"Connect"** on your cluster
5. Choose **"Connect your application"**
6. Copy the connection string — it looks like:
   ```
   mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```
7. Replace `<password>` with your actual database password
8. Add `/nexus-chat` before the `?` so it becomes:
   ```
   mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/nexus-chat?retryWrites=true&w=majority
   ```
9. Under **Network Access**, click **"Add IP Address"** → **"Allow Access from Anywhere"** (0.0.0.0/0)

### 3B — Cloudinary (Free Media Storage)

1. Go to https://cloudinary.com
2. Sign up for a free account
3. Go to your **Dashboard**
4. Copy these three values:
   - **Cloud Name** (e.g. `dxyz12345`)
   - **API Key** (e.g. `123456789012345`)
   - **API Secret** (e.g. `abc123xyz...`)

### 3C — JWT Secret

This is just a random secret string you make up. Use this or generate your own:
```
nexus_chat_super_secret_jwt_2024_change_me
```

---

## STEP 4 — Configure Backend Environment

1. Inside VS Code, open the `backend/` folder
2. Create a new file called `.env` (not `.env.example`)
3. Paste this content and fill in YOUR values:

```env
MONGO_URI=mongodb+srv://YOUR_USERNAME:YOUR_PASSWORD@cluster0.xxxxx.mongodb.net/nexus-chat?retryWrites=true&w=majority
JWT_SECRET=nexus_chat_super_secret_jwt_2024_change_me
CLOUDINARY_CLOUD_NAME=your_cloud_name_here
CLOUDINARY_API_KEY=your_api_key_here
CLOUDINARY_API_SECRET=your_api_secret_here
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
```

> ⚠️ Never commit this file to Git. It's already in .gitignore.

---

## STEP 5 — Configure Frontend Environment

1. Open the `frontend/` folder
2. Create a new file called `.env`
3. Paste this content:

```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

---

## STEP 6 — Install Dependencies

Open TWO terminals in VS Code (click the `+` icon in the terminal panel).

**Terminal 1 — Backend:**
```bash
cd backend
npm install
```

**Terminal 2 — Frontend:**
```bash
cd frontend
npm install
```

Wait for both to finish. You'll see a `node_modules` folder appear in each.

---

## STEP 7 — Run the Application Locally

Keep both terminals open.

**Terminal 1 — Start Backend:**
```bash
cd backend
npm run dev
```

You should see:
```
✅ MongoDB connected
🚀 Server running on port 5000
```

**Terminal 2 — Start Frontend:**
```bash
cd frontend
npm run dev
```

You should see:
```
  VITE v5.x.x  ready in 500ms
  ➜  Local:   http://localhost:5173/
```

---

## STEP 8 — Open the App

Open your browser and go to:
```
http://localhost:5173
```

You should see the Nexus Chat loading screen counting 0 → 100, then the login page.

**Test it:**
1. Click **"Create one"** to register
2. Fill in name, email, password
3. Register → you'll be automatically logged in
4. Open a second browser (or incognito window) and register another account
5. Search for the other user → click to chat → send messages in real time!

---

## VS Code Recommended Extensions

Install these from the Extensions panel (`Ctrl + Shift + X`):

- **ES7+ React/Redux/React-Native snippets** — React shortcuts
- **Prettier - Code formatter** — Auto-format code
- **ESLint** — Catch code errors
- **GitLens** — Better Git integration
- **Thunder Client** — Test API endpoints inside VS Code
- **MongoDB for VS Code** — Browse your database

---

# 🌐 DEPLOYMENT GUIDE

Deploy frontend to **Vercel**, backend to **Render**, database on **MongoDB Atlas**.

---

## DEPLOY STEP 1 — Push Code to GitHub

```bash
# In the nexus-chat root folder
git init
git add .
git commit -m "Initial commit — Nexus Chat"
```

Create a new **empty** repository on https://github.com (don't add README), then:

```bash
git remote add origin https://github.com/YOUR_USERNAME/nexus-chat.git
git branch -M main
git push -u origin main
```

---

## DEPLOY STEP 2 — Deploy Backend to Render

1. Go to https://render.com → Sign up / Login (free tier available)
2. Click **"New +"** → **"Web Service"**
3. Connect your GitHub account → Select your `nexus-chat` repo
4. Fill in the settings:
   - **Name:** `nexus-chat-backend`
   - **Root Directory:** `backend`
   - **Runtime:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Plan:** Free
5. Click **"Add Environment Variables"** and add ALL your backend `.env` values:
   ```
   MONGO_URI          = your full atlas connection string
   JWT_SECRET         = your jwt secret
   CLOUDINARY_CLOUD_NAME = your cloud name
   CLOUDINARY_API_KEY    = your api key
   CLOUDINARY_API_SECRET = your api secret
   NODE_ENV           = production
   CLIENT_URL         = https://nexus-chat.vercel.app   ← update after Vercel deploy
   ```
6. Click **"Create Web Service"**
7. Wait ~3 minutes for the first deploy
8. Copy your backend URL — it will look like:
   ```
   https://nexus-chat-backend.onrender.com
   ```

---

## DEPLOY STEP 3 — Deploy Frontend to Vercel

1. Go to https://vercel.com → Sign up / Login with GitHub
2. Click **"Add New Project"**
3. Import your `nexus-chat` GitHub repository
4. Configure the project:
   - **Framework Preset:** Vite
   - **Root Directory:** `frontend`  ← IMPORTANT: click "Edit" and type `frontend`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
5. Click **"Environment Variables"** and add:
   ```
   VITE_API_URL     = https://nexus-chat-backend.onrender.com/api
   VITE_SOCKET_URL  = https://nexus-chat-backend.onrender.com
   ```
6. Click **"Deploy"**
7. Wait ~2 minutes
8. Copy your frontend URL — it will look like:
   ```
   https://nexus-chat.vercel.app
   ```

---

## DEPLOY STEP 4 — Update CORS on Render

1. Go back to Render → your backend service
2. Go to **Environment** tab
3. Update `CLIENT_URL` to your actual Vercel URL:
   ```
   CLIENT_URL = https://nexus-chat.vercel.app
   ```
4. Click **"Save Changes"** — Render will auto-redeploy

---

## DEPLOY STEP 5 — Test Production App

Open your Vercel URL in a browser. Everything should work exactly like local.

If Socket.IO doesn't connect on Render free tier, go to Render → your service → **Settings** → make sure it's not sleeping (free tier sleeps after 15 minutes of inactivity — first request after sleep takes ~30 seconds).

---

# 🔧 COMMON ERRORS & FIXES

| Error | Fix |
|-------|-----|
| `Cannot connect to MongoDB` | Check MONGO_URI in .env, whitelist your IP in Atlas |
| `Network Access denied` in Atlas | Go to Atlas → Network Access → Add 0.0.0.0/0 |
| `CORS error` in browser | Make sure CLIENT_URL in backend .env matches your frontend URL exactly |
| `Cloudinary upload failed` | Double-check all 3 Cloudinary values in .env |
| `Socket.IO not connecting` | Make sure VITE_SOCKET_URL points to your backend URL |
| `401 Unauthorized` after refresh | This is normal if token expired (30 day expiry) — log in again |
| Port 5000 already in use | Change PORT in backend .env to 5001 |
| `npm install` fails | Delete `node_modules` folder and `package-lock.json`, then run again |
| Vercel build fails | Make sure Root Directory is set to `frontend` in Vercel project settings |

---

# 📝 QUICK REFERENCE

| Command | What it does |
|---------|-------------|
| `cd backend && npm run dev` | Start backend in development mode |
| `cd frontend && npm run dev` | Start frontend in development mode |
| `cd frontend && npm run build` | Build frontend for production |
| `git add . && git commit -m "msg" && git push` | Push changes to GitHub (triggers redeploy) |

---

## Tech Stack Summary

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite, React Router, CSS Modules |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas + Mongoose |
| Real-time | Socket.IO |
| Auth | JWT + bcryptjs |
| Media | Cloudinary + Multer |
| Deployment | Vercel (frontend) + Render (backend) |
