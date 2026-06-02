# Hippograph

A cross-platform mobile app for tracking events and visualizing their frequency and correlations over time.

Built with Expo.

## Features

- Record events with customizable buttons
- Configure event types with colors and value inputs
- View frequency graphs, scatter plots, and matrix views
- Filter and analyze events over different time frames
- Optional Strava integration for activity syncing
- Persistent local storage

## Quick start

### Prerequisites

- Node.js (>=18)
- [Expo Go](https://expo.dev/go) on your phone (iOS or Android)

### Installation

```bash
cd HippographExpo
npm install
npm start
```

Scan the QR code with Expo Go. Make sure your phone and computer are on the same Wi‑Fi network.

## Project structure

```
src/
  ├── App.tsx
  ├── components/
  ├── design-system/
  ├── navigation/
  ├── screens/
  ├── services/
  └── types/
```

## Strava integration

To enable Strava syncing, create a `.env` file in `HippographExpo`:

```env
EXPO_PUBLIC_STRAVA_CLIENT_ID=your_client_id
EXPO_PUBLIC_STRAVA_CLIENT_SECRET=your_client_secret
```

Register your app at [Strava API settings](https://www.strava.com/settings/api) and use the redirect URI `hippograph://auth`.

## License

MIT
