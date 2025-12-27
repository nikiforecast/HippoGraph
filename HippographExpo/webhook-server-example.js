/**
 * Example Strava Webhook Server
 * 
 * This is a simple Express server that handles Strava webhook events.
 * 
 * Setup:
 * 1. Install dependencies: npm install express
 * 2. Set environment variable: export STRAVA_WEBHOOK_VERIFY_TOKEN=your_verify_token
 * 3. Run: node webhook-server-example.js
 * 4. Use ngrok to expose: ngrok http 3000
 * 5. Use the ngrok HTTPS URL as your webhook callback URL
 */

const express = require('express');
const app = express();
const port = process.env.PORT || 3000;

// Store verify token (in production, use environment variable)
const VERIFY_TOKEN = process.env.STRAVA_WEBHOOK_VERIFY_TOKEN || 'your_verify_token_here';

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Webhook verification endpoint (GET request from Strava)
// Strava will call this when you create a webhook subscription
app.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  console.log('Webhook verification request:', { mode, token, challenge });

  if (mode === 'subscribe' && token === VERIFY_TOKEN) {
    console.log('✓ Webhook verified successfully');
    res.status(200).json({ 'hub.challenge': challenge });
  } else {
    console.log('✗ Webhook verification failed');
    res.sendStatus(403);
  }
});

// Webhook event endpoint (POST request from Strava)
// Strava will call this whenever an activity is created, updated, or deleted
app.post('/webhook', async (req, res) => {
  const body = req.body;

  console.log('Webhook event received:', JSON.stringify(body, null, 2));

  // Verify this is a Strava webhook
  if (body.object_type === 'activity') {
    const activityId = body.object_id;
    const aspectType = body.aspect_type; // 'create', 'update', or 'delete'
    const ownerId = body.owner_id;

    console.log(`\n📥 Webhook Event:`);
    console.log(`   Activity ID: ${activityId}`);
    console.log(`   Aspect Type: ${aspectType}`);
    console.log(`   Owner ID: ${ownerId}`);

    // Handle the webhook event
    if (aspectType === 'create' || aspectType === 'update') {
      console.log(`   → Activity ${activityId} needs to be synced`);
      
      // TODO: Implement your sync logic here
      // Option 1: Send push notification to mobile app
      // Option 2: Store in database/queue for app to poll
      // Option 3: Use a real-time service (Pusher, Ably, Firebase)
      
      // Example: Store activity ID in a queue/database
      // await storeActivityForSync(ownerId, activityId);
      
      // Example: Send push notification
      // await sendPushNotification(ownerId, { 
      //   type: 'strava_activity',
      //   activityId,
      //   aspectType 
      // });
    } else if (aspectType === 'delete') {
      console.log(`   → Activity ${activityId} was deleted`);
      // Handle deletion if needed
    }
  }

  // Always respond with 200 OK to acknowledge receipt
  res.status(200).json({ received: true });
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.listen(port, () => {
  console.log(`\n🚀 Strava Webhook Server running on port ${port}`);
  console.log(`📡 Webhook endpoint: http://localhost:${port}/webhook`);
  console.log(`🔑 Verify token: ${VERIFY_TOKEN}`);
  console.log(`\n💡 To expose publicly, run: ngrok http ${port}\n`);
});


