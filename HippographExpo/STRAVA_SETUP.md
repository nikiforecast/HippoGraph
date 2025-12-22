# Strava API Integration Setup Guide

This guide will walk you through setting up the Strava API integration for Hippograph.

## Prerequisites

1. A Strava account
2. Access to Strava API (free for personal use)

## Step 1: Create a Strava Application

1. Go to [Strava API Settings](https://www.strava.com/settings/api)
2. Click "Create App" or "Register Your Application"
3. Fill in the application details:
   - **Application Name**: Hippograph (or your preferred name)
   - **Category**: Other
   - **Website**: Your website URL (optional)
   - **Application Description**: "Personal activity tracking app"
   - **Authorization Callback Domain**: Enter `localhost` (this field is required by Strava's form, but your mobile app will use the custom URI scheme `hippograph://auth` configured in the app)
4. Click "Create"
5. Note down your **Client ID** and **Client Secret**

## Step 2: Configure Environment Variables

You need to set your Strava API credentials as environment variables. Create a `.env` file in the `HippographExpo` directory:

```env
EXPO_PUBLIC_STRAVA_CLIENT_ID=your_client_id_here
EXPO_PUBLIC_STRAVA_CLIENT_SECRET=your_client_secret_here
```

**Important**: For Expo, environment variables must be prefixed with `EXPO_PUBLIC_` to be accessible in the app.

## Step 3: Configure Redirect URI

The app is configured to use the redirect URI scheme `hippograph://auth`. This is already set up in `app.json`:

- iOS: `scheme: "hippograph"`
- Android: `scheme: "hippograph"`

When registering your Strava app, you may need to add this redirect URI, but for mobile apps, Strava typically handles this automatically.

## Step 4: Install Dependencies

Run the following command to install the required dependencies:

```bash
npm install
```

The following packages are required:
- `expo-auth-session` - For OAuth authentication
- `expo-web-browser` - For handling the authentication flow

## Step 5: Test the Integration

1. Start your Expo development server:
   ```bash
   npm start
   ```

2. Open the app on your device or simulator

3. Navigate to **Settings** → **Strava Integration**

4. Tap **"Connect Strava"**

5. You'll be redirected to Strava's authorization page. Log in and authorize the app.

6. You'll be redirected back to Hippograph, and your account will be connected.

7. Tap **"Sync activities"** to import your running and cycling activities.

## How It Works

### Activity Mapping

The integration automatically maps Strava activities to Hippograph events:

- **Running activities** (`Run`, `Walk`, `Hike`) → **Running** event type
- **Cycling activities** (`Ride`, `VirtualRide`, `EBikeRide`) → **Cycling** event type

### Data Synced

For each activity, the following data is imported:

- **Distance** (in km or miles, based on your event type configuration)
- **Duration** (hours, minutes, or seconds)
- **Pace** (minutes per km or mile)
- **Activity name** (as note)
- **Activity description** (if available)

### Event Types Created

When you first sync, the app will automatically create two preset event types if they don't exist:

1. **Running** - Includes Distance, Duration, and Pace
2. **Cycling** - Includes Distance, Duration, and Pace

### Sync Behavior

- Only syncs activities that haven't been imported before
- Incremental sync: Only fetches activities after the last sync timestamp
- Duplicate prevention: Checks for existing events with the same timestamp and type

## Troubleshooting

### "Strava client ID not configured" Error

- Make sure you've created a `.env` file with your credentials
- Verify the environment variables are prefixed with `EXPO_PUBLIC_`
- Restart your Expo development server after adding environment variables

### Authentication Fails

- Check that your Client ID and Client Secret are correct
- Verify your Strava app is active in the Strava API settings
- Make sure you're using the correct redirect URI scheme

### Activities Not Syncing

- Check your internet connection
- Verify your Strava account is still connected (check Settings)
- Try disconnecting and reconnecting your Strava account
- Check the console for error messages

### Token Expired

The app automatically refreshes expired tokens. If you see authentication errors:

1. Disconnect Strava in Settings
2. Reconnect Strava
3. Try syncing again

## API Rate Limits

Strava has rate limits for API calls:
- **Default**: 600 requests per 15 minutes
- **Daily**: 30,000 requests per day

The sync function fetches activities in batches of 100, so you should be well within these limits for normal use.

## Security Notes

- Never commit your `.env` file to version control
- Add `.env` to your `.gitignore` file
- Keep your Client Secret secure
- The access tokens are stored securely using AsyncStorage

## Next Steps

After setting up the integration:

1. Connect your Strava account
2. Sync your activities
3. View your synced activities in the Events screen
4. Create graphs to visualize your activity data

## Support

If you encounter issues:

1. Check the console logs for error messages
2. Verify your Strava API credentials
3. Ensure all dependencies are installed
4. Check that your app.json configuration is correct

