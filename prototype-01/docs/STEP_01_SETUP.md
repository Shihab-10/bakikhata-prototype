# Step 01 — Setup and first run (Windows / PowerShell)

Follow these steps in order. The app has demo data, so you can inspect the mobile screens before creating a real account.

## A. Extract and open
1. Download and extract `BakiKhata_Prototype_01.zip`.
2. Open the extracted `bakikhata-prototype-01` folder in VS Code.
3. Open VS Code Terminal → PowerShell.

## B. Check tools
Run:

```powershell
node -v
npm -v
python --version
```

Expo SDK 58 requires Node.js 22.13 or newer. If Node is older, update Node before continuing. Python 3.12+ is recommended.

## C. Start PostgreSQL
If Docker Desktop is installed and running:

```powershell
docker compose up -d postgres
docker compose ps
```

If you already have PostgreSQL installed locally, create a database named `bakikhata` and use your own username/password in `backend/.env` instead. Do not start both databases on the same port.

## D. Backend setup
From the project root:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
Copy-Item .env.example .env
```

The supplied local-development template uses SQLite so the API can run without Docker. If you started PostgreSQL in Step C, change `DATABASE_URL` in `backend/.env` to your PostgreSQL connection string before starting the API.

If PowerShell blocks activation, run this once in the current terminal:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\.venv\Scripts\Activate.ps1
```

Now start the API:

```powershell
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Open `http://127.0.0.1:8000/docs` in your browser. Health check: `http://127.0.0.1:8000/health`.

Keep this terminal running.

## E. Mobile setup (open a second VS Code terminal)
From the project root:

```powershell
cd mobile
Copy-Item .env.example .env
npm install
npx expo install --fix
npx expo install expo-constants expo-linking expo-sqlite expo-network expo-secure-store expo-speech expo-crypto expo-status-bar @expo/vector-icons react-native-safe-area-context react-native-screens react-native-gesture-handler
npx expo-doctor
```

### Configure API address
- Android emulator: `EXPO_PUBLIC_API_URL=http://10.0.2.2:8000/api/v1`
- Physical Android phone: set the PC's local IPv4 address, for example `EXPO_PUBLIC_API_URL=http://192.168.0.105:8000/api/v1`.

To find your PC IPv4 address, run `ipconfig` and look under the Wi-Fi adapter. The phone and PC must be on the same Wi-Fi. Allow Python/port 8000 through Windows Firewall on private networks if prompted.

Edit `mobile/.env` and replace the URL. Restart Expo after changing `.env`.

## F. Build and start the mobile app
For the complete app (including the native speech module), use a development build. Install Android Studio and Android SDK, connect a phone with USB debugging enabled or start an emulator, then run:

```powershell
npx expo run:android
```

This generates the native Android project and builds/installs the development app. After adding or changing native modules/config plugins, rebuild the app. For later Metro sessions, run `npx expo start --dev-client --lan`.

## G. Demo flow to test
1. Tap **ডেমো হিসেবে প্রবেশ করুন**.
2. Dashboard → **বাকি যোগ**.
3. Select a customer, enter amount and save.
4. Open the customer ledger and confirm the balance changed.
5. Record a payment and confirm the balance decreased.
6. Open History and verify both entries.
7. Turn on Airplane Mode and create another entry. It should remain on the phone with Pending Sync status.
8. When online and logged in to a backend account, use Sync Center to upload pending operations.

Demo mode uses local sample data and does not upload it to PostgreSQL. To test real server sync, register a shop through the app while the backend is running.

## Troubleshooting
- `node` not recognized: reinstall Node.js LTS and reopen VS Code.
- `python` not recognized: install Python 3.12+ and check “Add Python to PATH”.
- Database connection refused: confirm PostgreSQL is running and `.env` has the right port/password.
- Phone cannot reach API: use the PC Wi-Fi IPv4, not `localhost`; check firewall.
- Voice module missing in Expo Go: expected. Build the native development app with `npx expo run:android`.
- Bangla offline voice unavailable: this depends on device/installed speech model. Manual entry remains available; do not switch to paid cloud speech without approval.


## F2. Web preview (desktop browser)

The API client now selects a browser-safe default for Expo Web:

- Desktop browser: `http://127.0.0.1:8000/api/v1`
- Android emulator: `http://10.0.2.2:8000/api/v1`
- Physical Android phone: set `EXPO_PUBLIC_API_URL` in `mobile/.env` to the PC's Wi-Fi IPv4 address, for example `http://192.168.0.94:8000/api/v1`.

The backend `.env` must allow the exact Expo Web origin. The functional repair script adds the common local origins for ports 8081, 8082, and 8083. Restart Uvicorn after changing backend `.env`.

To start the web preview in a second terminal:

```powershell
cd mobile
npx expo start --web --clear --port 8083
```

If port 8083 is already occupied, stop the old Metro process with `Ctrl+C` or choose another free port and add that port's `http://localhost:<port>` and `http://127.0.0.1:<port>` origins to backend `CORS_ORIGINS`.

Web preview is for UI and API workflow testing. Native Bengali speech recognition must be tested in an Android development build.
