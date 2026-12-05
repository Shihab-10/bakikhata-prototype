$ErrorActionPreference = "Stop"
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw "Node.js not found. Install Node 22.13+ first." }
$nodeVersion = (node -v).Trim().TrimStart('v').Split('.')
if ([int]$nodeVersion[0] -lt 22 -or ([int]$nodeVersion[0] -eq 22 -and [int]$nodeVersion[1] -lt 13)) { throw "Expo SDK 58 needs Node 22.13+. Current: $(node -v)" }
npm install
npx expo install --fix
npx expo install expo-constants expo-linking expo-status-bar expo-sqlite expo-network expo-secure-store expo-speech expo-crypto @expo/vector-icons react-native-safe-area-context react-native-screens react-native-gesture-handler
npx expo-doctor
