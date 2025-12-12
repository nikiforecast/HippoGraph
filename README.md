# Hippograph - Expo Version

A cross-platform mobile app for tracking events and visualizing their frequency and correlations over time.

**Built with Expo** - No Xcode or Android Studio setup required! 🎉

## Features

- ✅ Record events with customizable buttons
- ✅ Configure your own event types with colors
- ✅ View frequency graphs over time
- ✅ Analyze correlations between events
- ✅ Control time frame (day, week, month)
- ✅ Persistent local storage

## Quick Start

### Prerequisites

- Node.js (>=18)
- Expo Go app on your phone (iOS or Android)

### Installation

Dependencies are already installed! Just start the app:

```bash
npm start
```

### Running the App

#### Option 1: Expo Go (Easiest - No Setup!)

1. Install **Expo Go** on your phone:
   - [iOS App Store](https://apps.apple.com/app/expo-go/id982107779)
   - [Google Play Store](https://play.google.com/store/apps/details?id=host.exp.exponent)

2. Start the development server:
   ```bash
   npm start
   ```

3. Scan the QR code with:
   - **iOS**: Camera app
   - **Android**: Expo Go app

That's it! The app will load on your phone. 🚀

#### Option 2: iOS Simulator (macOS only)

```bash
npm run ios
```

Requires Xcode Command Line Tools (but not full Xcode).

#### Option 3: Android Emulator

```bash
npm run android
```

Requires Android Studio and an emulator.

#### Option 4: Web Browser

```bash
npm run web
```

## Project Structure

```
src/
  ├── App.tsx                 # Main app with navigation
  ├── types/                  # TypeScript definitions
  ├── services/               # Business logic
  │   ├── StorageService.ts   # AsyncStorage wrapper
  │   └── AnalyticsService.ts # Data analysis
  ├── screens/                # Screen components
  │   ├── HomeScreen.tsx      # Event recording
  │   ├── GraphScreen.tsx     # Graph visualization
  │   └── ConfigScreen.tsx    # Event configuration
  └── components/            # Reusable components
      ├── EventButton.tsx
      └── TimeFrameSelector.tsx
```

## Usage

1. **Configure Events**: Go to the "Configure" tab to add/edit event types
2. **Record Events**: Use the "Record" tab to tap buttons and record events
3. **View Analytics**: Check the "Graph" tab to see frequency charts and correlations

## Advantages of Expo

- ✅ **No Xcode needed** - Test on iOS without installing Xcode
- ✅ **No Android Studio needed** - Use Expo Go app
- ✅ **Fast development** - Instant reload on your phone
- ✅ **Easy sharing** - Share QR code with others
- ✅ **Cross-platform** - One codebase for iOS, Android, and Web

## Building for Production

When ready to build standalone apps:

```bash
# Install EAS CLI
npm install -g eas-cli

# Configure
eas build:configure

# Build
eas build --platform ios
eas build --platform android
```

## Troubleshooting

- **Metro bundler issues**: `npm start -- --clear`
- **Expo Go connection issues**: Make sure phone and computer are on same WiFi
- **Dependencies**: Run `npm install` if you see missing module errors

## Learn More

- [Expo Documentation](https://docs.expo.dev/)
- [React Navigation](https://reactnavigation.org/)
- [React Native Chart Kit](https://github.com/indiespirit/react-native-chart-kit)

