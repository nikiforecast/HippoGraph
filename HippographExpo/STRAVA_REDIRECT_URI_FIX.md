# Fix: Strava "Invalid redirect_uri" Error

## The Problem

You're getting: `{"message": "Bad Request", "errors": [{"resource": "Application", "field": "redirect_uri", "code": "invalid"}]}`

This means Strava doesn't recognize the redirect URI we're sending.

## Root Cause

Strava's "Authorization Callback Domain" field (`localhost`) is for **web applications only**. For mobile apps, Strava handles redirect URIs differently.

## Solution Options

### Option 1: Use http://localhost (Current Implementation)

The code now uses `http://localhost` as the redirect URI, which matches your Strava settings.

**Problem**: When Strava redirects to `http://localhost?code=...`, it won't automatically open your app. You'll need to manually copy the code from the browser.

**Workaround**: After Strava redirects, copy the `code` parameter from the URL and we can add a manual entry option.

### Option 2: Register Custom URI Scheme with Strava (Recommended)

1. **Contact Strava Support** via their API support channels
2. Request to register your custom URI scheme: `hippograph://auth`
3. Once registered, update the code to use:
   ```typescript
   return 'hippograph://auth';
   ```

### Option 3: Use a Web Redirect Page

1. Set up a simple web page (e.g., `https://yourdomain.com/strava-callback`)
2. Register this URL in Strava's "Authorization Callback Domain"
3. Have the web page redirect to `hippograph://auth?code=...`
4. Your app will receive the deep link

### Option 4: Manual Code Entry (Temporary)

For now, we can add a manual code entry option:
1. After Strava redirects to `http://localhost?code=...`
2. Copy the code from the browser URL
3. Paste it into the app
4. Complete authentication

## Quick Test

Try connecting to Strava now with `http://localhost` as the redirect URI. Strava should accept it, but you'll need to manually handle getting the code back to the app.

## Next Steps

1. **Try the current implementation** - it should at least get past the "invalid redirect_uri" error
2. **If it works but you can't get the code back**, we can add a manual code entry feature
3. **For production**, contact Strava to register your custom URI scheme

Let me know what happens when you try connecting now!


