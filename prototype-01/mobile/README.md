# Mobile app notes

- Expo SDK 58 / React Native 0.88 / React 19.3.
- Local SQLite is the source of truth for immediate offline writes.
- `sync_outbox` records every operation with a stable operation ID.
- Voice recognition is a native platform integration through `expo-speech-recognition`.
- The app requests on-device recognition (`requiresOnDeviceRecognition: true`). Unsupported Bangla/device combinations fall back to manual input.
- The demo dataset is local only. Register/login to connect to the FastAPI backend.

After changing Expo/native dependencies, run `npx expo install --fix`, `npx expo-doctor`, and rebuild the Android development app.
