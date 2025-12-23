# Fix: Strava "Invalid redirect_uri" Error

## The Problem

Strava is rejecting the redirect URI with error: `"redirect_uri": "invalid"`

## The Solution

Strava's "Authorization Callback Domain" field is for **web apps only**. For mobile apps, you need to register the redirect URI differently.

### Option 1: Use http://localhost (Recommended for Testing)

1. In Strava API settings, keep "Authorization Callback Domain" as `localhost`
2. The code will use `http://localhost` as the redirect URI
3. **Note**: This requires manual handling - after Strava redirects, you'll need to copy the code from the browser

### Option 2: Register Custom URI Scheme (Recommended for Production)

For mobile apps, Strava should accept custom URI schemes, but you may need to:

1. **Contact Strava Support** to register your custom URI scheme (`hippograph://auth`)
2. Or use a different redirect URI format that Strava accepts

### Option 3: Use Expo's Redirect URI Helper

If you have `expo-auth-session` working, it can generate the correct redirect URI format. But since we removed that dependency, we're using a custom scheme.

## Current Implementation

The code currently uses `hippograph://auth` as the redirect URI. If Strava rejects this, try:

1. **Change to `http://localhost`**: Update `getRedirectUri()` to return `'http://localhost'`
2. **Register with Strava**: Contact Strava support to register your custom scheme
3. **Use a web redirect**: Set up a web page that redirects to your app

## Quick Fix to Try

Update the redirect URI in the code to match what's in your Strava settings:

```typescript
private getRedirectUri(): string {
  return 'http://localhost';
}
```

Then manually handle the redirect (copy the code from the browser URL after Strava redirects).

## Alternative: Use Expo Auth Session (If Native Modules Work)

If you can get native modules working, `expo-auth-session` handles this automatically and generates the correct redirect URI format that Strava accepts.


