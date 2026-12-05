<<<<<<< HEAD
# Decision Assistant

**Decision Assistant** is an intelligent decision analysis and recommendation platform built using **Python, Django REST Framework, React, TypeScript, and Tailwind CSS**. 

The platform helps users overcome decision paralysis by providing an objective, structured, and transparent framework for evaluating major personal, financial, career, and professional choices. The application serves as a unified codebase that runs as both a responsive web application and a native Android application using **Capacitor**.

---

## Key Features

1. **Multi-Step Decision Wizard**: Step-by-step guidance from creating details, setting options, configuring weighted criteria, rating items, and advantages/disadvantages.
2. **Weighted Scoring Algorithm**: Standardizes weights and scores to produce transparent, normalized mathematical ratings (0-100).
3. **Risk Analysis**: Assess risk factors (probability × impact) with mitigation advice.
4. **Financial Impact Assessment**: View initial investments, annual outflows, anticipated savings, and returns.
5. **What-If Scenario Simulator**: Adjust weights dynamically in real-time to watch rankings recalculate instantly.
6. **Explainable Recommendations**: Get confidence levels, explicit justifications, and tradeoffs for top selections.
7. **AI Chatbot Assistant**: A contextual chat interface to query calculations and details.
8. **Printable Decision Reports**: Export analysis to PDF or hardcopy.
9. **Interactive Dashboard & Insights**: View cognitive workload trends and category breakdowns.
10. **Native Android Support (Capacitor)**: Built-in splash screens, onboarding screens, connection status checks, swipeable comparison cards, and touch navigation.

---

## Tech Stack

- **Backend**: Django 4+, Django REST Framework, Django ORM, SimpleJWT Auth, MySQL 8.0.
- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Lucide Icons, Capacitor.

---

## Installation & Setup

### 1. Database & Backend Setup

1. **MySQL 8.0 Setup**:
   Ensure MySQL 8.0 server is installed and running. Create the database:
   ```sql
   CREATE DATABASE decision_assistant CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```

2. Navigate to the `backend/` directory:
   ```bash
   cd backend
   ```
3. Install Python dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Set up environment variables. Copy `.env.example` to `.env` and verify your MySQL 8.0 credentials:
   ```bash
   copy .env.example .env
   ```
5. Perform migrations:
   ```bash
   python manage.py makemigrations accounts decisions
   python manage.py migrate
   ```
6. Create the default admin user:
   ```bash
   python create_admin.py
   ```
   *Note: This creates/updates the default administrator account with email `admin@gmail.com` and password `admin`.*
7. Seed initial mock templates, career options, and users (Admin & Demo):
   ```bash
   python manage.py seed_data
   ```
8. Start the backend development server:
   ```bash
   python manage.py runserver
   ```
   The backend will be running at `http://127.0.0.1:8000/`.

---

### 2. Frontend Setup (Web Dev Server)

1. Navigate to the `frontend/` directory:
   ```bash
   cd ../frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the Vite development server:
   ```bash
   npm run dev
   ```
   The frontend will be running at `http://localhost:3000/`.

---

### 3. Real-Time Cloudflare Tunnel / Server Sync

To connect your mobile app or external frontend to your local backend in real time:

1. **Option A: Cloudflare Tunnel (Recommended)**:
   ```bash
   cloudflared tunnel --url http://127.0.0.1:8000
   ```
   
   Copy your generated tunnel URL (e.g., `https://your-tunnel-name.trycloudflare.com`).

2. **Configure in Frontend**:
   - Tap the **Server Settings / Config** icon (⚙️) on the Login page header.
   - Paste your Cloudflare Tunnel URL or Local Wi-Fi IP (e.g. `http://192.168.1.X:8000`).
   - (Optional) Enter your Cloudflare Access API Key if enabled.
   - Tap **Test Connection** followed by **Apply URL**. Real-time synchronization is now active.

---

### 4. Android Mobile Packaging (Capacitor)

To compile the React project and package it as a native Android application using Android Studio:

1. Build the production-optimized web assets:
   ```bash
   npm run build
   ```
2. Initialize and sync Capacitor assets into the Android native platform package:
   ```bash
   npx cap add android
   npx cap sync
   ```
3. Open the Android project inside **Android Studio**:
   ```bash
   npx cap open android
   ```
4. **Build APK/AAB**:
   - In Android Studio, wait for Gradle sync to complete.
   - Go to `Build > Build Bundle(s) / APK(s) > Build APK(s)`.
   - The compiled `.apk` will be outputted under `android/app/build/outputs/apk/debug/app-debug.apk` and is ready for installation on any physical Android device.

---

## 🤖 AI Model Configuration

All AI assistant and LLM operations across the entire application are managed from a **centralized configuration** in the main settings file (`backend/core_config/settings.py`):

```python
# AI / Groq Centralized Configuration
GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
AI_PROVIDER = os.getenv("AI_PROVIDER", "groq")
AI_MODEL = "openai/gpt-oss-120b"
AI_MAX_OUTPUT_TOKENS = int(os.getenv("AI_MAX_OUTPUT_TOKENS", "65536"))
AI_TEMPERATURE = float(os.getenv("AI_TEMPERATURE", "0.7"))
AI_REASONING_EFFORT = os.getenv("AI_REASONING_EFFORT", "medium")

AI_CONFIG = {
    "provider": AI_PROVIDER,
    "model": AI_MODEL,
    "max_output_tokens": AI_MAX_OUTPUT_TOKENS,
    "temperature": AI_TEMPERATURE,
    "reasoning_effort": AI_REASONING_EFFORT,
}
```

### Changing the AI Model (Single Source of Truth)

To change the AI model across the entire application (Chat, Recommendations, Decision Analysis, and Tooling):

1. Open `backend/core_config/settings.py`.
2. Locate `AI_MODEL`.
3. Replace the model string (e.g. `AI_MODEL = "openai/gpt-oss-120b"` or another supported model).
4. Restart the backend server (`python manage.py runserver`).

> **Zero Hardcoding**: Individual services, views, routers, and frontend components never hard-code the model name. All components consume `settings.AI_MODEL` / `settings.AI_CONFIG["model"]`.
=======
# Decision-Assistant
My major project
>>>>>>> bb64e9917583ed1faef61bdec7dbecb97a2e93cb
