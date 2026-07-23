# Android scaffold boundary

The native Android project is generated and validated after Java 17 and the approved Android SDK are
installed. React Native is pinned to 0.86.0. Nx targets are explicit because `@nx/react-native`
23.1.0 does not yet declare compatibility with React Native 0.86.

The checked-in `PassOSSecureOfflineStore` defines the production offline data boundary: SQLite
persists only AES-256-GCM ciphertext and nonces, while each device key remains non-exportable in
Android Keystore. The full generated Android project must preserve this implementation and exercise
it during the Phase 17 device qualification matrix.
