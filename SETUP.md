# ProcessPilot AI — Local Setup Guide (Windows)

This guide gets ProcessPilot AI running on your Windows PC from scratch.
**Beginner-friendly. Every step is spelled out.**

Total time: about **40 minutes** the first time, **5 seconds** every time after.

---

## What you're about to install

Three programs need to be installed once on your PC. After that, the app starts with a double-click.

| Program | Why we need it | Size |
|---|---|---|
| **Python 3.11** | Runs the backend (the brain) | ~30 MB |
| **Node.js 20 LTS** | Runs the frontend (the dashboard UI) | ~30 MB |
| **MongoDB Community** | Stores all the shift data | ~300 MB |

Plus you'll create an **Anthropic API key** (free signup, $5 prepaid for the AI feature).

---

## Step 1 — Install Python 3.11

1. Go to https://www.python.org/downloads/
2. Click the big yellow **"Download Python 3.x.x"** button
3. Run the installer
4. **IMPORTANT:** On the first installer screen, **check the box "Add python.exe to PATH"** at the bottom
5. Click **"Install Now"**
6. When it finishes, click **"Close"**

**Test it worked:** Open Command Prompt (press Windows key, type `cmd`, press Enter) and run:
```
python --version
```
You should see something like `Python 3.11.x` or `Python 3.12.x`. If you see "command not found," you forgot to check the PATH box — uninstall and reinstall.

---

## Step 2 — Install Node.js 20 LTS

1. Go to https://nodejs.org
2. Click the **"LTS"** download button (left side)
3. Run the installer
4. Click **Next** through every screen, accepting defaults
5. Click **Install** at the end, then **Finish**

**Test it worked:** In a *new* Command Prompt window, run:
```
node --version
npm --version
```
You should see `v20.x.x` and a number like `10.x.x`.

---

## Step 3 — Install MongoDB Community Server

1. Go to https://www.mongodb.com/try/download/community
2. Make sure **Version** says the current 7.x or 8.x release, **Platform** says **Windows**, **Package** says **msi**
3. Click **Download** (file is ~300 MB)
4. Run the installer
5. Click **Next** through the screens, accepting defaults, until you reach **"Service Configuration"**
6. **IMPORTANT:** Leave the **"Install MongoDB as a Service"** box CHECKED. This means MongoDB starts automatically with your PC.
7. Continue clicking **Next**, then **Install**
8. Wait for installation (5-10 minutes). You can uncheck "Install MongoDB Compass" at the end to save time — we don't need it.

**Test it worked:** Open Command Prompt and run:
```
mongod --version
```
You should see version info. If you don't, restart your PC and try again.

---

## Step 4 — Get your Anthropic API key

The AI Root Cause feature needs this. Without it, everything else still works — only the "Analyze with AI" button will show an error.

1. Go to https://console.anthropic.com
2. Sign up with your email (or Google account)
3. Verify your email
4. Click **Settings** in the left menu → **Billing**
5. Add **$5** of prepaid credit (one-time, no subscription). Use a debit/credit card.
6. Click **Settings** → **API Keys** → **Create Key**
7. Give it a name like "ProcessPilot local"
8. **COPY THE KEY IMMEDIATELY** — it looks like `sk-ant-api03-xxxxxxx...`. You can't see it again after closing the popup.
9. Paste it somewhere safe (like Notepad) for the next step.

---

## Step 5 — Extract and configure ProcessPilot

1. Extract the ZIP file you downloaded to a folder you'll remember — for example `C:\ProcessPilot`
2. Open the folder. You should see:
   ```
   backend/
   frontend/
   setup.bat
   start.bat
   SETUP.md
   sample_kiln.csv
   ```
3. Open the `backend` folder
4. Find the file `.env.example`
5. **Copy** it (Ctrl+C) and **paste** it in the same folder (Ctrl+V). Windows will name the copy `.env.example - Copy`.
6. Rename `.env.example - Copy` to just `.env` (delete the `.example - Copy` part)
   - If Windows asks "are you sure you want to remove the extension," click **Yes**
7. Open `.env` in **Notepad** (right-click → Open with → Notepad)
8. Find the line that says:
   ```
   ANTHROPIC_API_KEY=sk-ant-PASTE-YOUR-KEY-HERE
   ```
9. Replace `sk-ant-PASTE-YOUR-KEY-HERE` with the actual key you copied from console.anthropic.com
10. Save and close Notepad (Ctrl+S, then close)

Do the same thing in the `frontend` folder:
11. Open the `frontend` folder
12. Copy `.env.example` to `.env` (same trick as before)
13. You don't need to edit this one — defaults are correct.

---

## Step 6 — Run setup (once)

In Windows Explorer, navigate to your ProcessPilot folder (`C:\ProcessPilot`).

**Double-click `setup.bat`**.

A black window will open and start downloading dependencies. This takes **5–8 minutes** the first time. Don't close the window — let it finish. When you see "Setup complete!" press any key.

---

## Step 7 — Launch the app

**Double-click `start.bat`**.

Two black windows open (backend + frontend). After about 30 seconds, your browser opens to `http://localhost:3000` and you see the ProcessPilot dashboard.

**To stop the app:** close both black windows.

---

## Daily use

Once everything is installed, **only Step 7 is needed**. Double-click `start.bat`, wait 30 seconds, your dashboard opens.

---

## Troubleshooting

### "python is not recognized as an internal or external command"
You forgot to check **"Add Python to PATH"** during install. Uninstall Python and reinstall, this time checking the box.

### "npm is not recognized..."
Restart your Command Prompt (close all windows and open a fresh one). If still broken, restart your PC.

### "Error: connect ECONNREFUSED 127.0.0.1:27017"
MongoDB is not running. Open Windows Services (press Windows key, type `services.msc`, press Enter). Find **MongoDB Server** in the list, right-click → **Start**.

### Backend window closes immediately
Open Command Prompt manually, navigate to your folder, and run:
```
cd C:\ProcessPilot\backend
venv\Scripts\activate.bat
uvicorn server:app --port 8000
```
The error message will be visible. Most common cause: `.env` file missing or API key not pasted correctly.

### Frontend shows "Network Error" on every page
Your backend isn't running. Check the backend window for errors.

### AI Root Cause button shows error
Either:
- Your Anthropic API key is invalid (re-copy from console.anthropic.com)
- Your Anthropic account is out of credits (add more at console.anthropic.com → Billing)

### The browser doesn't open automatically
Open it manually and go to: **http://localhost:3000**

---

## Cost reality check

- **Hosting:** ₹0 (it runs on your PC)
- **MongoDB:** ₹0 (local install)
- **Anthropic API:** ~₹4–12 per "Analyze with AI" click. Your $5 credit gives you 30–100 analyses.
- **Total monthly cost:** Whatever you spend on AI clicks. Realistically ₹0–₹200/month for portfolio demos.

---

## When you're ready to put this online

Right now the app only works on your PC. To make it accessible from anywhere (interviewers, friends, your phone), you have three options:

1. **Quick demo:** use **ngrok** (free) to create a temporary public URL while your PC is on
2. **Permanent free hosting:** Render free tier + MongoDB Atlas (~₹0 + your API key costs)
3. **Permanent paid hosting:** Railway (~₹400/month)

Ask Claude (this assistant) for the deployment guide when you're ready.

---

*Generated for: portfolio-quality independent local deployment of ProcessPilot AI*
