# Strava Webhook Setup Guide

This guide explains how to set up automatic Strava activity syncing using webhooks.

## Overview

Strava webhooks allow your app to receive real-time notifications when new activities are created, updated, or deleted. This enables automatic syncing without manual intervention.

## Architecture

Since webhooks require a publicly accessible URL, you'll need:

1. **Backend Webhook Endpoint** - A server that receives webhook events from Strava
2. **Mobile App** - Your React Native app that syncs activities when notified

## Option 1: Simple Backend Server (Recommended for Development)

### Step 1: Create a Simple Express Server

Create a new file `webhook-server.js`:

```javascript
const express = require('express');
const app = express();
const port = process.env.PORT || 3000;

// Store verify token (in production, use environment variable)
const VERIFY_TOKEN = process.env.STRAVA_WEBHOOK_VERIFY_TOKEN || 'your_verify_token_here';

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Webhook verification endpoint (GET request from Strava)
app.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === VERIFY_TOKEN) {
    console.log('Webhook verified');
    res.status(200).json({ 'hub.challenge': challenge });
  } else {
    res.sendStatus(403);
  }
});

// Webhook event endpoint (POST request from Strava)
app.post('/webhook', async (req, res) => {
  const body = req.body;

  // Verify this is a Strava webhook
  if (body.object_type === 'activity') {
    const activityId = body.object_id;
    const aspectType = body.aspect_type; // 'create', 'update', or 'delete'
    const ownerId = body.owner_id;

    console.log(`Webhook received: ${aspectType} activity ${activityId} for athlete ${ownerId}`);

    // Handle the webhook event
    if (aspectType === 'create' || aspectType === 'update') {
      // Trigger sync in your mobile app
      // Option 1: Use push notifications (Firebase, OneSignal, etc.)
      // Option 2: Store in database and have app poll
      // Option 3: Use a service like Pusher or Ably for real-time updates
      
      console.log(`Activity ${activityId} needs to be synced`);
      
      // Example: Send push notification or store in queue
      // await sendPushNotification(ownerId, { activityId, type: aspectType });
    }
  }

  res.status(200).send('EVENT_RECEIVED');
});

app.listen(port, () => {
  console.log(`Webhook server listening on port ${port}`);
});
```

### Step 2: Make Server Publicly Accessible

For development, use **ngrok**:

```bash
# Install ngrok
npm install -g ngrok

# Start your server
node webhook-server.js

# In another terminal, expose it
ngrok http 3000
```

Copy the HTTPS URL (e.g., `https://abc123.ngrok.io`) - this is your webhook callback URL.

### Step 3: Create Webhook Subscription from Mobile App

In your mobile app, after connecting to Strava:

```typescript
import StravaService from './services/StravaService';

// After successful Strava authentication
const webhookUrl = 'https://your-webhook-url.com/webhook'; // Use ngrok URL for dev
const result = await StravaService.createWebhookSubscription(webhookUrl);

if (result.success) {
  console.log('Webhook subscription created:', result.webhookId);
} else {
  console.error('Failed to create webhook:', result.error);
}
```

## Option 2: Serverless Function (Recommended for Production)

### Using Vercel/Netlify Functions

Create `api/webhook.js`:

```javascript
export default async function handler(req, res) {
  const VERIFY_TOKEN = process.env.STRAVA_WEBHOOK_VERIFY_TOKEN;

  if (req.method === 'GET') {
    // Verification
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];

    if (mode === 'subscribe' && token === VERIFY_TOKEN) {
      return res.status(200).json({ 'hub.challenge': challenge });
    }
    return res.status(403).send('Forbidden');
  }

  if (req.method === 'POST') {
    // Webhook event
    const { object_type, object_id, aspect_type, owner_id } = req.body;

    if (object_type === 'activity' && (aspect_type === 'create' || aspect_type === 'update')) {
      // Process webhook event
      // Send push notification or store in database
      console.log(`Activity ${object_id} ${aspect_type} for athlete ${owner_id}`);
    }

    return res.status(200).json({ received: true });
  }

  return res.status(405).send('Method not allowed');
}
```

Deploy to Vercel/Netlify and use the function URL as your webhook callback.

## Option 3: Use a Webhook Proxy Service

Services like **Pipedream**, **Zapier**, or **Make.com** can handle webhooks and forward them to your app via push notifications or API calls.

## Mobile App Integration

### 1. Add Webhook Management to Settings

Add UI in SettingsScreen to:
- View webhook status
- Create/delete webhook subscription
- Enter webhook callback URL

### 2. Handle Webhook Events

When your backend receives a webhook:

**Option A: Push Notifications**
- Send push notification to user's device
- App receives notification and triggers sync

**Option B: Polling**
- Backend stores activity IDs in database
- App polls backend periodically for new activities
- Sync when new activities found

**Option C: Real-time Updates**
- Use service like Pusher, Ably, or Firebase Realtime Database
- Backend publishes webhook events to channel
- App subscribes and syncs on events

### 3. Sync on Webhook Event

When app receives webhook notification:

```typescript
// In your app, when webhook event is received
const syncResult = await StravaService.syncActivities(false);
console.log(`Synced ${syncResult.synced} new activities`);
```

## Security Considerations

1. **Verify Webhook Origin**: Always verify the webhook comes from Strava
2. **Use HTTPS**: Always use HTTPS for webhook endpoints
3. **Verify Token**: Use the verify token to ensure webhook is legitimate
4. **Rate Limiting**: Implement rate limiting on your webhook endpoint
5. **Authentication**: Consider adding authentication to your webhook endpoint

## Testing

1. Create webhook subscription
2. Create a test activity in Strava
3. Check your webhook endpoint logs
4. Verify sync happens in mobile app

## Troubleshooting

- **Webhook not receiving events**: Check that callback URL is publicly accessible and returns 200 OK
- **Verification fails**: Ensure verify token matches
- **Events not syncing**: Check that webhook handler triggers sync in mobile app

## Next Steps

1. Set up your webhook endpoint (choose Option 1, 2, or 3 above)
2. Add webhook management UI to SettingsScreen
3. Implement push notifications or polling mechanism
4. Test with real Strava activities


