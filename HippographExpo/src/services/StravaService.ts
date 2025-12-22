import AsyncStorage from '@react-native-async-storage/async-storage';
import {Linking} from 'react-native';
import {Event, EventType} from '../types';
import StorageService from './StorageService';

const STRAVA_TOKEN_KEY = '@hippograph:strava_token';
const STRAVA_REFRESH_TOKEN_KEY = '@hippograph:strava_refresh_token';
const STRAVA_TOKEN_EXPIRES_KEY = '@hippograph:strava_token_expires';
const STRAVA_ATHLETE_KEY = '@hippograph:strava_athlete';
const STRAVA_LAST_SYNC_KEY = '@hippograph:strava_last_sync';
const STRAVA_WEBHOOK_ID_KEY = '@hippograph:strava_webhook_id';
const STRAVA_WEBHOOK_VERIFY_TOKEN_KEY = '@hippograph:strava_webhook_verify_token';

// Strava API endpoints
const STRAVA_AUTH_URL = 'https://www.strava.com/oauth/authorize';
const STRAVA_TOKEN_URL = 'https://www.strava.com/oauth/token';
const STRAVA_API_BASE = 'https://www.strava.com/api/v3';

// You'll need to set these in your environment or app config
// For now, we'll use placeholder values - you'll need to register your app at https://www.strava.com/settings/api
const STRAVA_CLIENT_ID = process.env.EXPO_PUBLIC_STRAVA_CLIENT_ID || '';
const STRAVA_CLIENT_SECRET = process.env.EXPO_PUBLIC_STRAVA_CLIENT_SECRET || '';

// Strava activity types that map to running/cycling
export type StravaActivityType = 
  | 'Run' 
  | 'Ride' 
  | 'VirtualRide' 
  | 'EBikeRide'
  | 'Walk'
  | 'Hike'
  | 'Swim'
  | 'Workout';

export interface StravaActivity {
  id: number;
  name: string;
  type: StravaActivityType;
  distance: number; // meters
  moving_time: number; // seconds
  elapsed_time: number; // seconds
  total_elevation_gain: number; // meters
  start_date: string; // ISO 8601 date
  start_date_local: string; // ISO 8601 date
  timezone: string;
  start_latlng?: [number, number];
  end_latlng?: [number, number];
  average_speed?: number; // meters per second
  max_speed?: number; // meters per second
  average_cadence?: number;
  average_heartrate?: number;
  max_heartrate?: number;
  calories?: number;
  description?: string;
}

export interface StravaAthlete {
  id: number;
  username: string;
  firstname: string;
  lastname: string;
  profile_medium: string;
  profile: string;
}

interface StravaTokenResponse {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  athlete: StravaAthlete;
}

class StravaService {

  // Get redirect URI for OAuth
  // IMPORTANT: For mobile apps, Strava requires the redirect_uri to be registered
  // The "Authorization Callback Domain" field in Strava is for web apps only
  // For mobile apps, you need to register the custom URI scheme with Strava
  private getRedirectUri(): string {
    // Use http://localhost for development/testing
    // This matches the "Authorization Callback Domain" in Strava settings
    return 'http://localhost';
  }

  // Check if Strava is connected
  async isConnected(): Promise<boolean> {
    try {
      const token = await AsyncStorage.getItem(STRAVA_TOKEN_KEY);
      const expiresAt = await AsyncStorage.getItem(STRAVA_TOKEN_EXPIRES_KEY);
      
      if (!token || !expiresAt) {
        return false;
      }

      // Check if token is expired
      const expiresAtNum = parseInt(expiresAt, 10);
      if (Date.now() / 1000 >= expiresAtNum) {
        // Try to refresh token
        const refreshed = await this.refreshToken();
        return refreshed;
      }

      return true;
    } catch (error) {
      console.error('Error checking Strava connection:', error);
      return false;
    }
  }

  // Get stored athlete info
  async getAthlete(): Promise<StravaAthlete | null> {
    try {
      const athleteData = await AsyncStorage.getItem(STRAVA_ATHLETE_KEY);
      return athleteData ? JSON.parse(athleteData) : null;
    } catch (error) {
      console.error('Error getting athlete:', error);
      return null;
    }
  }

  // Get last sync timestamp
  async getLastSync(): Promise<number | null> {
    try {
      const lastSync = await AsyncStorage.getItem(STRAVA_LAST_SYNC_KEY);
      if (!lastSync) return null;
      
      const timestamp = parseInt(lastSync, 10);
      
      // Check if timestamp is invalid (NaN, 0, or in the future)
      if (isNaN(timestamp) || timestamp === 0 || timestamp > Date.now()) {
        console.warn(`Invalid last sync timestamp detected: ${lastSync}, clearing it`);
        await this.clearLastSync();
        return null;
      }
      
      return timestamp;
    } catch (error) {
      console.error('Error getting last sync:', error);
      return null;
    }
  }

  // Set last sync timestamp
  private async setLastSync(timestamp: number): Promise<void> {
    try {
      // Validate timestamp is not in the future
      if (timestamp > Date.now()) {
        console.warn(`Attempted to set last sync to future timestamp: ${new Date(timestamp).toISOString()}, ignoring`);
        return;
      }
      await AsyncStorage.setItem(STRAVA_LAST_SYNC_KEY, timestamp.toString());
    } catch (error) {
      console.error('Error setting last sync:', error);
    }
  }
  
  // Clear last sync timestamp (for forcing full re-sync)
  async clearLastSync(): Promise<void> {
    try {
      await AsyncStorage.removeItem(STRAVA_LAST_SYNC_KEY);
    } catch (error) {
      console.error('Error clearing last sync:', error);
    }
  }

  // Authenticate with Strava using React Native Linking (no native modules required)
  // Returns {success: true} if automatic redirect works, or {success: false, needsManualCode: true} if manual entry needed
  async authenticate(): Promise<{success: boolean; error?: string; needsManualCode?: boolean; authUrl?: string}> {
    try {
      if (!STRAVA_CLIENT_ID) {
        return {
          success: false,
          error: 'Strava client ID not configured. Please set EXPO_PUBLIC_STRAVA_CLIENT_ID in your environment.',
        };
      }

      const redirectUri = this.getRedirectUri();
      
      // Build OAuth URL
      const authUrl = new URL(STRAVA_AUTH_URL);
      authUrl.searchParams.append('client_id', STRAVA_CLIENT_ID);
      authUrl.searchParams.append('redirect_uri', redirectUri);
      authUrl.searchParams.append('response_type', 'code');
      authUrl.searchParams.append('scope', 'activity:read');
      authUrl.searchParams.append('approval_prompt', 'force');
      
      console.log('Opening Strava OAuth URL:', authUrl.toString());
      console.log('Redirect URI:', redirectUri);

      // Set up listener for the redirect
      return new Promise((resolve) => {
        let resolved = false;
        let subscription: {remove: () => void} | null = null;
        
        const cleanup = () => {
          if (subscription) {
            subscription.remove();
            subscription = null;
          }
        };
        
        const handleUrl = async (event: {url: string}) => {
          if (resolved) return;
          
          try {
            // Handle both http://localhost and hippograph://auth redirects
            const url = event.url;
            if (url.startsWith('http://localhost') || url.startsWith('hippograph://auth')) {
              // Extract query parameters
              const urlObj = new URL(url.replace('hippograph://auth', 'http://localhost'));
              const code = urlObj.searchParams.get('code');
              const error = urlObj.searchParams.get('error');
              
              resolved = true;
              cleanup();
              
              if (error) {
                resolve({
                  success: false,
                  error: error || 'Authentication failed',
                });
                return;
              }
              
              if (code) {
                // Exchange code for token
                const tokenResult = await this.exchangeCodeForToken(code);
                resolve(tokenResult);
                return;
              }
              
              resolve({
                success: false,
                error: 'No authorization code received',
              });
            }
          } catch (err: any) {
            if (!resolved) {
              resolved = true;
              cleanup();
              resolve({
                success: false,
                error: err.message || 'Failed to process authentication response',
              });
            }
          }
        };

        // Listen for the redirect
        subscription = Linking.addEventListener('url', handleUrl);
        
        // Check if app was opened with a URL
        Linking.getInitialURL().then((url) => {
          if (url && (url.startsWith('http://localhost') || url.startsWith('hippograph://auth'))) {
            handleUrl({url});
          }
        });

        // Open the OAuth URL
        Linking.openURL(authUrl.toString()).then(() => {
          // After opening, wait a bit to see if redirect happens automatically
          // If not, return needsManualCode
          setTimeout(() => {
            if (!resolved) {
              // Redirect didn't happen automatically - user needs to manually enter code
              resolved = true;
              cleanup();
              resolve({
                success: false,
                needsManualCode: true,
                authUrl: authUrl.toString(),
              });
            }
          }, 2000); // Wait 2 seconds to see if redirect happens
        }).catch((err) => {
          if (!resolved) {
            resolved = true;
            cleanup();
            resolve({
              success: false,
              error: `Failed to open browser: ${err.message}`,
            });
          }
        });

        // Timeout after 5 minutes
        setTimeout(() => {
          if (!resolved) {
            resolved = true;
            cleanup();
            resolve({
              success: false,
              error: 'Authentication timed out',
            });
          }
        }, 5 * 60 * 1000);
      });
    } catch (error: any) {
      console.error('Strava authentication error:', error);
      return {
        success: false,
        error: error.message || 'Authentication failed',
      };
    }
  }

  // Manually exchange authorization code for token (for manual code entry)
  async authenticateWithCode(code: string): Promise<{success: boolean; error?: string}> {
    if (!code || code.trim() === '') {
      return {
        success: false,
        error: 'Authorization code is required',
      };
    }
    return await this.exchangeCodeForToken(code.trim());
  }

  // Exchange authorization code for access token
  private async exchangeCodeForToken(code: string): Promise<{success: boolean; error?: string}> {
    try {
      const redirectUri = this.getRedirectUri();
      
      // Strava API requires form-encoded data, not JSON
      const params = new URLSearchParams();
      params.append('client_id', STRAVA_CLIENT_ID);
      params.append('client_secret', STRAVA_CLIENT_SECRET);
      params.append('code', code);
      params.append('grant_type', 'authorization_code');
      
      const response = await fetch(STRAVA_TOKEN_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: params.toString(),
      });

      if (!response.ok) {
        const errorData = await response.text();
        console.error('Token exchange error:', errorData);
        return {
          success: false,
          error: 'Failed to exchange code for token',
        };
      }

      const data: StravaTokenResponse = await response.json();

      // Store tokens
      await AsyncStorage.setItem(STRAVA_TOKEN_KEY, data.access_token);
      await AsyncStorage.setItem(STRAVA_REFRESH_TOKEN_KEY, data.refresh_token);
      await AsyncStorage.setItem(STRAVA_TOKEN_EXPIRES_KEY, data.expires_at.toString());
      await AsyncStorage.setItem(STRAVA_ATHLETE_KEY, JSON.stringify(data.athlete));

      return {success: true};
    } catch (error: any) {
      console.error('Token exchange error:', error);
      return {
        success: false,
        error: error.message || 'Failed to exchange code for token',
      };
    }
  }

  // Refresh access token
  private async refreshToken(): Promise<boolean> {
    try {
      const refreshToken = await AsyncStorage.getItem(STRAVA_REFRESH_TOKEN_KEY);
      if (!refreshToken) {
        return false;
      }

      // Strava API requires form-encoded data, not JSON
      const params = new URLSearchParams();
      params.append('client_id', STRAVA_CLIENT_ID);
      params.append('client_secret', STRAVA_CLIENT_SECRET);
      params.append('refresh_token', refreshToken);
      params.append('grant_type', 'refresh_token');

      const response = await fetch(STRAVA_TOKEN_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: params.toString(),
      });

      if (!response.ok) {
        console.error('Token refresh failed');
        return false;
      }

      const data: StravaTokenResponse = await response.json();

      // Store new tokens
      await AsyncStorage.setItem(STRAVA_TOKEN_KEY, data.access_token);
      await AsyncStorage.setItem(STRAVA_REFRESH_TOKEN_KEY, data.refresh_token);
      await AsyncStorage.setItem(STRAVA_TOKEN_EXPIRES_KEY, data.expires_at.toString());

      return true;
    } catch (error) {
      console.error('Token refresh error:', error);
      return false;
    }
  }

  // Get access token (with refresh if needed)
  private async getAccessToken(): Promise<string | null> {
    try {
      let token = await AsyncStorage.getItem(STRAVA_TOKEN_KEY);
      const expiresAt = await AsyncStorage.getItem(STRAVA_TOKEN_EXPIRES_KEY);

      if (!token || !expiresAt) {
        return null;
      }

      // Check if token is expired (with 5 minute buffer)
      const expiresAtNum = parseInt(expiresAt, 10);
      if (Date.now() / 1000 >= expiresAtNum - 300) {
        // Refresh token
        const refreshed = await this.refreshToken();
        if (!refreshed) {
          return null;
        }
        token = await AsyncStorage.getItem(STRAVA_TOKEN_KEY);
      }

      return token;
    } catch (error) {
      console.error('Error getting access token:', error);
      return null;
    }
  }

  // Fetch activities from Strava
  async fetchActivities(after?: number, perPage: number = 30): Promise<StravaActivity[]> {
    try {
      const token = await this.getAccessToken();
      if (!token) {
        throw new Error('Not authenticated');
      }

      // Strava API expects per_page between 1 and 200, default is 30
      const validPerPage = Math.min(Math.max(1, perPage), 200);
      
      // Strava API expects Unix timestamp in seconds, not milliseconds
      // Convert milliseconds to seconds if after is provided
      const afterSeconds = after ? Math.floor(after / 1000) : undefined;
      
      let url = `${STRAVA_API_BASE}/athlete/activities?per_page=${validPerPage}`;
      if (afterSeconds) {
        url += `&after=${afterSeconds}`;
      }

      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        // Get error details for better debugging
        let errorMessage = `API error: ${response.status}`;
        try {
          const errorData = await response.text();
          console.error('Strava API error response:', errorData);
          errorMessage = `API error: ${response.status} - ${errorData}`;
        } catch (e) {
          // Ignore error parsing error response
        }
        
        if (response.status === 401) {
          // Token expired, try to refresh
          const refreshed = await this.refreshToken();
          if (refreshed) {
            // Retry with new token
            const newToken = await this.getAccessToken();
            if (newToken) {
              // Rebuild URL with correct after parameter
              let retryUrl = `${STRAVA_API_BASE}/athlete/activities?per_page=${validPerPage}`;
              if (afterSeconds) {
                retryUrl += `&after=${afterSeconds}`;
              }
              const retryResponse = await fetch(retryUrl, {
                headers: {
                  Authorization: `Bearer ${newToken}`,
                },
              });
              if (retryResponse.ok) {
                return await retryResponse.json();
              }
            }
          }
          throw new Error('Authentication failed');
        }
        throw new Error(errorMessage);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching activities:', error);
      throw error;
    }
  }

  // Disconnect Strava
  async disconnect(): Promise<void> {
    try {
      // Delete webhook subscription if exists
      await this.deleteWebhookSubscription();
      
      await AsyncStorage.multiRemove([
        STRAVA_TOKEN_KEY,
        STRAVA_REFRESH_TOKEN_KEY,
        STRAVA_TOKEN_EXPIRES_KEY,
        STRAVA_ATHLETE_KEY,
        STRAVA_LAST_SYNC_KEY,
        STRAVA_WEBHOOK_ID_KEY,
        STRAVA_WEBHOOK_VERIFY_TOKEN_KEY,
      ]);
    } catch (error) {
      console.error('Error disconnecting Strava:', error);
      throw error;
    }
  }

  // Create webhook subscription
  // Note: This requires a publicly accessible callback URL (webhook endpoint)
  // You'll need to set up a backend server or use a service like ngrok for development
  async createWebhookSubscription(callbackUrl: string, verifyToken?: string): Promise<{success: boolean; webhookId?: number; error?: string}> {
    try {
      if (!STRAVA_CLIENT_ID || !STRAVA_CLIENT_SECRET) {
        return {
          success: false,
          error: 'Strava client ID and secret must be configured',
        };
      }

      // Generate a random verify token if not provided
      const token = verifyToken || `verify_${Date.now()}_${Math.random().toString(36).substring(7)}`;
      
      // Store verify token for later verification
      await AsyncStorage.setItem(STRAVA_WEBHOOK_VERIFY_TOKEN_KEY, token);

      // Create webhook subscription via Strava API
      const params = new URLSearchParams();
      params.append('client_id', STRAVA_CLIENT_ID);
      params.append('client_secret', STRAVA_CLIENT_SECRET);
      params.append('callback_url', callbackUrl);
      params.append('verify_token', token);

      const response = await fetch(`${STRAVA_API_BASE}/push_subscriptions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: params.toString(),
      });

      if (!response.ok) {
        const errorData = await response.text();
        console.error('Webhook subscription error:', errorData);
        return {
          success: false,
          error: `Failed to create webhook subscription: ${response.status}`,
        };
      }

      const data = await response.json();
      const webhookId = data.id;

      // Store webhook ID
      await AsyncStorage.setItem(STRAVA_WEBHOOK_ID_KEY, webhookId.toString());

      console.log(`Webhook subscription created: ID ${webhookId}`);
      return {
        success: true,
        webhookId,
      };
    } catch (error: any) {
      console.error('Error creating webhook subscription:', error);
      return {
        success: false,
        error: error.message || 'Failed to create webhook subscription',
      };
    }
  }

  // Get existing webhook subscriptions
  async getWebhookSubscriptions(): Promise<{success: boolean; subscriptions?: any[]; error?: string}> {
    try {
      if (!STRAVA_CLIENT_ID || !STRAVA_CLIENT_SECRET) {
        return {
          success: false,
          error: 'Strava client ID and secret must be configured',
        };
      }

      const params = new URLSearchParams();
      params.append('client_id', STRAVA_CLIENT_ID);
      params.append('client_secret', STRAVA_CLIENT_SECRET);

      const response = await fetch(`${STRAVA_API_BASE}/push_subscriptions?${params.toString()}`, {
        method: 'GET',
      });

      if (!response.ok) {
        const errorData = await response.text();
        console.error('Get webhook subscriptions error:', errorData);
        return {
          success: false,
          error: `Failed to get webhook subscriptions: ${response.status}`,
        };
      }

      const data = await response.json();
      return {
        success: true,
        subscriptions: data,
      };
    } catch (error: any) {
      console.error('Error getting webhook subscriptions:', error);
      return {
        success: false,
        error: error.message || 'Failed to get webhook subscriptions',
      };
    }
  }

  // Delete webhook subscription
  async deleteWebhookSubscription(): Promise<{success: boolean; error?: string}> {
    try {
      const webhookId = await AsyncStorage.getItem(STRAVA_WEBHOOK_ID_KEY);
      if (!webhookId) {
        // No webhook to delete
        return {success: true};
      }

      if (!STRAVA_CLIENT_ID || !STRAVA_CLIENT_SECRET) {
        return {
          success: false,
          error: 'Strava client ID and secret must be configured',
        };
      }

      const params = new URLSearchParams();
      params.append('client_id', STRAVA_CLIENT_ID);
      params.append('client_secret', STRAVA_CLIENT_SECRET);
      params.append('id', webhookId);

      const response = await fetch(`${STRAVA_API_BASE}/push_subscriptions/${webhookId}?${params.toString()}`, {
        method: 'DELETE',
      });

      if (!response.ok && response.status !== 404) {
        // 404 means webhook doesn't exist, which is fine
        const errorData = await response.text();
        console.error('Delete webhook subscription error:', errorData);
        return {
          success: false,
          error: `Failed to delete webhook subscription: ${response.status}`,
        };
      }

      // Remove stored webhook ID
      await AsyncStorage.removeItem(STRAVA_WEBHOOK_ID_KEY);
      await AsyncStorage.removeItem(STRAVA_WEBHOOK_VERIFY_TOKEN_KEY);

      console.log(`Webhook subscription deleted: ID ${webhookId}`);
      return {success: true};
    } catch (error: any) {
      console.error('Error deleting webhook subscription:', error);
      return {
        success: false,
        error: error.message || 'Failed to delete webhook subscription',
      };
    }
  }

  // Get stored webhook ID
  async getWebhookId(): Promise<number | null> {
    try {
      const webhookId = await AsyncStorage.getItem(STRAVA_WEBHOOK_ID_KEY);
      return webhookId ? parseInt(webhookId, 10) : null;
    } catch (error) {
      console.error('Error getting webhook ID:', error);
      return null;
    }
  }

  // Sync activities and convert to Hippograph events
  async syncActivities(forceFullSync: boolean = false): Promise<{synced: number; errors: number}> {
    try {
      let lastSync = forceFullSync ? null : await this.getLastSync();
      const now = Date.now();
      
      console.log(`Sync check: lastSync=${lastSync ? new Date(lastSync).toISOString() : 'null'}, now=${new Date(now).toISOString()}`);
      
      // Check if lastSync is in the future (invalid timestamp)
      if (lastSync && lastSync > now) {
        console.warn(`⚠️ Last sync timestamp is in the future (${new Date(lastSync).toISOString()}), clearing it`);
        await this.clearLastSync(); // Clear the invalid timestamp from storage
        lastSync = null;
        console.log('✓ Cleared invalid future timestamp');
      }
      
      const after = lastSync ? lastSync : undefined;
      
      if (forceFullSync) {
        console.log('Force full sync: fetching all activities');
      } else if (lastSync) {
        console.log(`Incremental sync: fetching activities after ${new Date(lastSync).toISOString()}`);
      } else {
        console.log('First sync: fetching all activities');
      }

      // Fetch activities from Strava
      const activities = await this.fetchActivities(after, 100);
      
      console.log(`Fetched ${activities.length} activities from Strava`);

      if (activities.length === 0) {
        return {synced: 0, errors: 0};
      }

      // Get event types for running and cycling (they should be in the preset list)
      const eventTypes = await StorageService.getEventTypes();
      let runningType = eventTypes.find(et => et.id === 'preset_running' && et.isPreset);
      let cyclingType = eventTypes.find(et => et.id === 'preset_cycling' && et.isPreset);

      // Create event types if they don't exist (fallback for backward compatibility)
      if (!runningType) {
        console.warn('Running event type not found in presets, creating dynamically');
        runningType = await this.createRunningEventType();
      }
      if (!cyclingType) {
        console.warn('Cycling event type not found in presets, creating dynamically');
        cyclingType = await this.createCyclingEventType();
      }

      if (!runningType || !cyclingType) {
        throw new Error('Failed to get or create Running/Cycling event types');
      }

      let synced = 0;
      let errors = 0;
      let skipped = 0;
      let latestTimestamp = lastSync || 0;

      // Get existing events once to avoid repeated calls
      const existingEvents = await StorageService.getEvents();
      console.log(`Checking against ${existingEvents.length} existing events`);

      // Convert activities to events
      for (const activity of activities) {
        try {
          console.log(`Processing activity ${activity.id}: ${activity.type} - ${activity.name}`);
          const event = await this.convertActivityToEvent(activity, runningType!, cyclingType!);
          if (event) {
            console.log(`Converted to event: typeId=${event.typeId}, timestamp=${new Date(event.timestamp).toISOString()}, values=${Object.keys(event.values || {}).length} fields`);
            
            // Check if event already exists (by checking if we have an event with same timestamp and type)
            // Also check by Strava activity ID in the event ID
            const exists = existingEvents.some(
              e => {
                // Check by timestamp and type (within 60 seconds)
                const timestampMatch = e.typeId === event.typeId && Math.abs(e.timestamp - event.timestamp) < 60000;
                // Check by Strava ID (event ID starts with 'strava_')
                const stravaIdMatch = e.id === event.id;
                return timestampMatch || stravaIdMatch;
              }
            );

            if (!exists) {
              await StorageService.addEvent(event);
              synced++;
              console.log(`✓ Synced activity ${activity.id}`);
            } else {
              skipped++;
              console.log(`⊘ Skipped activity ${activity.id} (duplicate)`);
            }

            // Track latest timestamp
            const activityTimestamp = new Date(activity.start_date).getTime();
            if (activityTimestamp > latestTimestamp) {
              latestTimestamp = activityTimestamp;
            }
          } else {
            console.log(`⊘ Skipping activity ${activity.id} (type: ${activity.type}) - not mapped to event type`);
            skipped++;
          }
        } catch (error) {
          console.error(`✗ Error syncing activity ${activity.id}:`, error);
          errors++;
        }
      }

      console.log(`Sync complete: ${synced} synced, ${skipped} skipped (duplicates), ${errors} errors`);

      // Update last sync timestamp
      if (latestTimestamp > 0) {
        await this.setLastSync(latestTimestamp);
      }

      return {synced, errors};
    } catch (error) {
      console.error('Error syncing activities:', error);
      throw error;
    }
  }

  // Convert Strava activity to Hippograph event
  private async convertActivityToEvent(
    activity: StravaActivity,
    runningType: EventType,
    cyclingType: EventType
  ): Promise<Event | null> {
    try {
      // Determine event type based on activity type
      let eventType: EventType;
      if (activity.type === 'Run' || activity.type === 'Walk' || activity.type === 'Hike') {
        eventType = runningType;
        console.log(`  → Mapping ${activity.type} to Running event type`);
      } else if (activity.type === 'Ride' || activity.type === 'VirtualRide' || activity.type === 'EBikeRide') {
        eventType = cyclingType;
        console.log(`  → Mapping ${activity.type} to Cycling event type`);
      } else {
        // Skip other activity types for now
        console.log(`  → Activity type ${activity.type} not supported`);
        return null;
      }

    // Convert distance from meters to km
    const distanceKm = activity.distance / 1000;
    
    // Convert time from seconds
    const movingTimeSeconds = activity.moving_time;
    const elapsedTimeSeconds = activity.elapsed_time;

    // Calculate pace (minutes per km)
    const paceMinutesPerKm = distanceKm > 0 ? (movingTimeSeconds / 60) / distanceKm : 0;

    // Create event with values
    const event: Event = {
      id: `strava_${activity.id}`,
      typeId: eventType.id,
      timestamp: new Date(activity.start_date).getTime(),
      note: activity.description || activity.name,
      values: {},
    };

    // Add values based on event type's value configs
    if (eventType.valueConfigs) {
      for (const valueConfig of eventType.valueConfigs) {
        if (valueConfig.id === 'preset_running_distance' || valueConfig.id === 'preset_cycling_distance') {
          // Distance - store in cm (base unit)
          if (valueConfig.specificUnit === 'km') {
            const distanceCm = distanceKm * 100000; // Convert km to cm
            event.values![valueConfig.id] = distanceCm;
          } else if (valueConfig.specificUnit === 'miles') {
            const distanceMiles = distanceKm / 1.60934;
            const distanceCm = distanceMiles * 160934.4; // Convert miles to cm
            event.values![valueConfig.id] = distanceCm;
          }
        } else if (valueConfig.id === 'preset_running_moving_time' || valueConfig.id === 'preset_cycling_duration') {
          // Moving time / Duration (for cycling, use moving_time as duration)
          // Store in the unit specified (minutes, hours, or seconds)
          if (valueConfig.specificUnit === 'hours') {
            event.values![valueConfig.id] = movingTimeSeconds / 3600;
          } else if (valueConfig.specificUnit === 'minutes') {
            event.values![valueConfig.id] = movingTimeSeconds / 60;
          } else if (valueConfig.specificUnit === 'seconds') {
            event.values![valueConfig.id] = movingTimeSeconds;
          }
        } else if (valueConfig.id === 'preset_running_elapsed_time') {
          // Elapsed time - store in the unit specified
          if (valueConfig.specificUnit === 'hours') {
            event.values![valueConfig.id] = elapsedTimeSeconds / 3600;
          } else if (valueConfig.specificUnit === 'minutes') {
            event.values![valueConfig.id] = elapsedTimeSeconds / 60;
          } else if (valueConfig.specificUnit === 'seconds') {
            event.values![valueConfig.id] = elapsedTimeSeconds;
          }
        } else if (valueConfig.id === 'preset_running_elevation') {
          // Elevation gain (convert meters to cm for storage)
          const elevationMeters = activity.total_elevation_gain || 0;
          const elevationCm = elevationMeters * 100; // Convert to cm for storage
          event.values![valueConfig.id] = elevationCm;
        } else if (valueConfig.id === 'preset_running_pace' || valueConfig.id === 'preset_cycling_pace') {
          // Pace (minutes per km) - store as number
          event.values![valueConfig.id] = paceMinutesPerKm;
        } else if (valueConfig.id === 'preset_running_avg_speed') {
          // Average speed (m/s) - store as number
          if (activity.average_speed !== undefined) {
            event.values![valueConfig.id] = activity.average_speed;
          }
        } else if (valueConfig.id === 'preset_running_max_speed') {
          // Max speed (m/s) - store as number
          if (activity.max_speed !== undefined) {
            event.values![valueConfig.id] = activity.max_speed;
          }
        } else if (valueConfig.id === 'preset_running_cadence') {
          // Average cadence - store as number
          if (activity.average_cadence !== undefined) {
            event.values![valueConfig.id] = Math.round(activity.average_cadence);
          }
        } else if (valueConfig.id === 'preset_running_avg_hr') {
          // Average heart rate - store as number
          if (activity.average_heartrate !== undefined) {
            event.values![valueConfig.id] = Math.round(activity.average_heartrate);
          }
        } else if (valueConfig.id === 'preset_running_max_hr') {
          // Max heart rate - store as number
          if (activity.max_heartrate !== undefined) {
            event.values![valueConfig.id] = Math.round(activity.max_heartrate);
          }
        } else if (valueConfig.id === 'preset_running_calories') {
          // Calories - store as number
          if (activity.calories !== undefined) {
            event.values![valueConfig.id] = Math.round(activity.calories);
          }
        } else if (valueConfig.unitType === 'distance') {
          // Fallback for other distance fields - store in cm
          if (valueConfig.specificUnit === 'km') {
            const distanceCm = distanceKm * 100000;
            event.values![valueConfig.id] = distanceCm;
          } else if (valueConfig.specificUnit === 'miles') {
            const distanceMiles = distanceKm / 1.60934;
            const distanceCm = distanceMiles * 160934.4;
            event.values![valueConfig.id] = distanceCm;
          }
        } else if (valueConfig.unitType === 'duration') {
          // Fallback for other duration fields
          if (valueConfig.specificUnit === 'hours') {
            event.values![valueConfig.id] = movingTimeSeconds / 3600;
          } else if (valueConfig.specificUnit === 'minutes') {
            event.values![valueConfig.id] = movingTimeSeconds / 60;
          } else if (valueConfig.specificUnit === 'seconds') {
            event.values![valueConfig.id] = movingTimeSeconds;
          }
        } else if (valueConfig.unitType === 'speed') {
          // Fallback for other speed fields
          event.values![valueConfig.id] = paceMinutesPerKm;
        }
      }
    }

      console.log(`  → Created event with ${Object.keys(event.values || {}).length} value fields`);
      return event;
    } catch (error) {
      console.error(`  ✗ Error converting activity ${activity.id} to event:`, error);
      return null;
    }
  }

  // Create running event type
  private async createRunningEventType(): Promise<EventType> {
    const runningType: EventType = {
      id: 'preset_running',
      name: 'Run',
      color: '#FF6B6B',
      icon: '🏃',
      isPreset: true,
      valueConfigs: [
        {
          id: 'preset_running_distance',
          label: 'Distance',
          valueType: 'units',
          unitType: 'distance',
          specificUnit: 'km',
        },
        {
          id: 'preset_running_moving_time',
          label: 'Moving time',
          valueType: 'units',
          unitType: 'duration',
          specificUnit: 'minutes',
        },
        {
          id: 'preset_running_pace',
          label: 'Average pace',
          valueType: 'units',
          unitType: 'speed',
          specificUnit: 'min_per_km',
        },
        {
          id: 'preset_running_elapsed_time',
          label: 'Elapsed time',
          valueType: 'units',
          unitType: 'duration',
          specificUnit: 'minutes',
        },
        {
          id: 'preset_running_elevation',
          label: 'Elevation gain',
          valueType: 'units',
          unitType: 'measurements',
          specificUnit: 'metres',
        },
        {
          id: 'preset_running_avg_speed',
          label: 'Average speed',
          valueType: 'custom',
          customValueConfig: {
            selectionType: 'number',
          },
        },
        {
          id: 'preset_running_max_speed',
          label: 'Max speed',
          valueType: 'custom',
          customValueConfig: {
            selectionType: 'number',
          },
        },
        {
          id: 'preset_running_cadence',
          label: 'Average cadence',
          valueType: 'custom',
          customValueConfig: {
            selectionType: 'number',
          },
        },
        {
          id: 'preset_running_avg_hr',
          label: 'Average heart rate',
          valueType: 'custom',
          customValueConfig: {
            selectionType: 'number',
          },
        },
        {
          id: 'preset_running_max_hr',
          label: 'Max heart rate',
          valueType: 'custom',
          customValueConfig: {
            selectionType: 'number',
          },
        },
        {
          id: 'preset_running_calories',
          label: 'Calories',
          valueType: 'custom',
          customValueConfig: {
            selectionType: 'number',
          },
        },
      ],
    };

    await StorageService.addEventType(runningType);
    return runningType;
  }

  // Create cycling event type
  private async createCyclingEventType(): Promise<EventType> {
    const cyclingType: EventType = {
      id: 'preset_cycling',
      name: 'Cycling',
      color: '#4ECDC4',
      icon: '🚴',
      isPreset: true,
      valueConfigs: [
        {
          id: 'preset_cycling_distance',
          label: 'Distance (km)',
          valueType: 'units',
          unitType: 'distance',
          specificUnit: 'km',
        },
        {
          id: 'preset_cycling_duration',
          label: 'Duration',
          valueType: 'units',
          unitType: 'duration',
          specificUnit: 'minutes',
        },
        {
          id: 'preset_cycling_pace',
          label: 'Pace',
          valueType: 'units',
          unitType: 'speed',
          specificUnit: 'min_per_km',
        },
      ],
    };

    await StorageService.addEventType(cyclingType);
    return cyclingType;
  }
}

export default new StravaService();
