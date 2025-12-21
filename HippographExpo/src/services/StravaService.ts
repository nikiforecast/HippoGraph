import AsyncStorage from '@react-native-async-storage/async-storage';
import {Event, EventType} from '../types';
import StorageService from './StorageService';

// Lazy load native modules to avoid breaking app if not available
let AuthSession: any = null;
let WebBrowser: any = null;

const loadNativeModules = async (): Promise<{AuthSession: any; WebBrowser: any} | null> => {
  if (!AuthSession || !WebBrowser) {
    try {
      // Try using require() first for CommonJS modules, then fall back to dynamic import
      let authSessionModule: any = null;
      let webBrowserModule: any = null;
      
      try {
        // Try require() for CommonJS compatibility
        const requireModule = eval('require');
        authSessionModule = requireModule('expo-auth-session');
        webBrowserModule = requireModule('expo-web-browser');
      } catch (requireError) {
        // Fall back to dynamic import if require fails
        const [authSessionResult, webBrowserResult] = await Promise.all([
          import('expo-auth-session').catch(() => null),
          import('expo-web-browser').catch(() => null),
        ]);
        authSessionModule = authSessionResult;
        webBrowserModule = webBrowserResult;
      }
      
      if (!authSessionModule || !webBrowserModule) {
        console.warn('Strava native modules not available. Please rebuild the app with native modules. See FIX_NATIVE_MODULE.md');
        return null;
      }
      
      // expo-auth-session exports: try different access patterns
      // Pattern 1: Direct named exports on module
      if (authSessionModule && typeof authSessionModule.makeRedirectUri === 'function') {
        AuthSession = authSessionModule;
      }
      // Pattern 2: Named exports on default
      else if (authSessionModule?.default && typeof authSessionModule.default.makeRedirectUri === 'function') {
        AuthSession = authSessionModule.default;
      }
      // Pattern 3: Try accessing through * import (all exports as object)
      else if (authSessionModule && typeof authSessionModule === 'object') {
        // The module itself might be the namespace
        AuthSession = authSessionModule;
      }
      
      WebBrowser = webBrowserModule?.default || webBrowserModule;
      
      // Verify we have the required functions
      if (!AuthSession || typeof AuthSession.makeRedirectUri !== 'function') {
        // If native modules aren't available, the import might succeed but exports are broken
        // Check if this is a native module error
        const hasNativeModuleError = !webBrowserModule || 
          (typeof webBrowserModule === 'object' && !webBrowserModule.maybeCompleteAuthSession);
        
        if (hasNativeModuleError) {
          console.warn('Native modules not available - expo-web-browser requires native code');
          return null;
        }
        
        const moduleInfo = {
          moduleType: typeof authSessionModule,
          moduleKeys: authSessionModule ? Object.keys(authSessionModule) : [],
          hasDefault: !!authSessionModule?.default,
          defaultType: typeof authSessionModule?.default,
          defaultKeys: authSessionModule?.default ? Object.keys(authSessionModule.default) : [],
        };
        console.error('expo-auth-session structure:', moduleInfo);
        // Don't throw - return null so the app can continue
        return null;
      }
      
      // Complete the auth session properly
      if (WebBrowser && WebBrowser.maybeCompleteAuthSession) {
        WebBrowser.maybeCompleteAuthSession();
      }
    } catch (error: any) {
      console.warn('Strava native modules not available:', error?.message || error);
      return null;
    }
  }
  return {AuthSession, WebBrowser};
};

const STRAVA_TOKEN_KEY = '@hippograph:strava_token';
const STRAVA_REFRESH_TOKEN_KEY = '@hippograph:strava_refresh_token';
const STRAVA_TOKEN_EXPIRES_KEY = '@hippograph:strava_token_expires';
const STRAVA_ATHLETE_KEY = '@hippograph:strava_athlete';
const STRAVA_LAST_SYNC_KEY = '@hippograph:strava_last_sync';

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
  private async getRedirectUri(): Promise<string> {
    // For Expo, use the default redirect scheme
    const modules = await loadNativeModules();
    if (!modules) {
      throw new Error('Native modules not available');
    }
    const {AuthSession: AuthSessionModule} = modules;
    
    // makeRedirectUri is a named export from expo-auth-session
    // The module structure shows it's on the default export
    const makeRedirectUri = AuthSessionModule.makeRedirectUri;
    
    if (!makeRedirectUri || typeof makeRedirectUri !== 'function') {
      console.error('AuthSessionModule structure:', Object.keys(AuthSessionModule));
      throw new Error('makeRedirectUri not available from expo-auth-session. Available keys: ' + Object.keys(AuthSessionModule).join(', '));
    }
    
    return makeRedirectUri({
      scheme: 'hippograph',
      path: 'auth',
    });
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
      return lastSync ? parseInt(lastSync, 10) : null;
    } catch (error) {
      console.error('Error getting last sync:', error);
      return null;
    }
  }

  // Set last sync timestamp
  private async setLastSync(timestamp: number): Promise<void> {
    try {
      await AsyncStorage.setItem(STRAVA_LAST_SYNC_KEY, timestamp.toString());
    } catch (error) {
      console.error('Error setting last sync:', error);
    }
  }

  // Authenticate with Strava
  async authenticate(): Promise<{success: boolean; error?: string}> {
    try {
      const modules = await loadNativeModules();
      if (!modules) {
        return {
          success: false,
          error: 'Strava integration requires native modules. Please rebuild the app. See FIX_NATIVE_MODULE.md for instructions.',
        };
      }
      
      const {AuthSession: AuthSessionModule} = modules;
      
      if (!STRAVA_CLIENT_ID) {
        return {
          success: false,
          error: 'Strava client ID not configured. Please set EXPO_PUBLIC_STRAVA_CLIENT_ID in your environment.',
        };
      }

      const redirectUri = await this.getRedirectUri();
      
      // AuthRequest and ResponseType are named exports on the default export
      const AuthRequest = AuthSessionModule.AuthRequest;
      const ResponseType = AuthSessionModule.ResponseType;
      
      if (!AuthRequest || !ResponseType) {
        console.error('AuthSessionModule available keys:', Object.keys(AuthSessionModule));
        return {
          success: false,
          error: 'expo-auth-session exports not available. Available keys: ' + Object.keys(AuthSessionModule).join(', '),
        };
      }
      
      const request = new AuthRequest({
        clientId: STRAVA_CLIENT_ID,
        scopes: ['activity:read'],
        responseType: ResponseType.Code,
        redirectUri,
        extraParams: {
          approval_prompt: 'force',
        },
      });

      const discovery = {
        authorizationEndpoint: STRAVA_AUTH_URL,
        tokenEndpoint: STRAVA_TOKEN_URL,
      };
      
      const result = await request.promptAsync(discovery);

      if (result.type === 'success' && result.params.code) {
        // Exchange code for token
        const tokenResult = await this.exchangeCodeForToken(result.params.code);
        return tokenResult;
      } else if (result.type === 'error') {
        return {
          success: false,
          error: result.error?.message || 'Authentication failed',
        };
      } else {
        return {
          success: false,
          error: 'Authentication cancelled',
        };
      }
    } catch (error: any) {
      console.error('Strava authentication error:', error);
      return {
        success: false,
        error: error.message || 'Authentication failed',
      };
    }
  }

  // Exchange authorization code for access token
  private async exchangeCodeForToken(code: string): Promise<{success: boolean; error?: string}> {
    try {
      const redirectUri = await this.getRedirectUri();
      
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

      let url = `${STRAVA_API_BASE}/athlete/activities?per_page=${perPage}`;
      if (after) {
        url += `&after=${after}`;
      }

      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        if (response.status === 401) {
          // Token expired, try to refresh
          const refreshed = await this.refreshToken();
          if (refreshed) {
            // Retry with new token
            const newToken = await this.getAccessToken();
            if (newToken) {
              const retryResponse = await fetch(url, {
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
        throw new Error(`API error: ${response.status}`);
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
      await AsyncStorage.multiRemove([
        STRAVA_TOKEN_KEY,
        STRAVA_REFRESH_TOKEN_KEY,
        STRAVA_TOKEN_EXPIRES_KEY,
        STRAVA_ATHLETE_KEY,
        STRAVA_LAST_SYNC_KEY,
      ]);
    } catch (error) {
      console.error('Error disconnecting Strava:', error);
      throw error;
    }
  }

  // Sync activities and convert to Hippograph events
  async syncActivities(): Promise<{synced: number; errors: number}> {
    try {
      const lastSync = await this.getLastSync();
      const after = lastSync ? lastSync : undefined;

      // Fetch activities from Strava
      const activities = await this.fetchActivities(after, 100);

      if (activities.length === 0) {
        return {synced: 0, errors: 0};
      }

      // Get or create event types for running and cycling
      const eventTypes = await StorageService.getEventTypes();
      let runningType = eventTypes.find(et => et.name === 'Running' && et.isPreset);
      let cyclingType = eventTypes.find(et => et.name === 'Cycling' && et.isPreset);

      // Create event types if they don't exist
      if (!runningType) {
        runningType = await this.createRunningEventType();
      }
      if (!cyclingType) {
        cyclingType = await this.createCyclingEventType();
      }

      let synced = 0;
      let errors = 0;
      let latestTimestamp = lastSync || 0;

      // Convert activities to events
      for (const activity of activities) {
        try {
          const event = await this.convertActivityToEvent(activity, runningType!, cyclingType!);
          if (event) {
            // Check if event already exists (by checking if we have an event with same timestamp and type)
            const existingEvents = await StorageService.getEvents();
            const exists = existingEvents.some(
              e => e.typeId === event.typeId && Math.abs(e.timestamp - event.timestamp) < 60000
            );

            if (!exists) {
              await StorageService.addEvent(event);
              synced++;
            }

            // Track latest timestamp
            const activityTimestamp = new Date(activity.start_date).getTime();
            if (activityTimestamp > latestTimestamp) {
              latestTimestamp = activityTimestamp;
            }
          }
        } catch (error) {
          console.error(`Error syncing activity ${activity.id}:`, error);
          errors++;
        }
      }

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
    // Determine event type based on activity type
    let eventType: EventType;
    if (activity.type === 'Run' || activity.type === 'Walk' || activity.type === 'Hike') {
      eventType = runningType;
    } else if (activity.type === 'Ride' || activity.type === 'VirtualRide' || activity.type === 'EBikeRide') {
      eventType = cyclingType;
    } else {
      // Skip other activity types for now
      return null;
    }

    // Convert distance from meters to km
    const distanceKm = activity.distance / 1000;
    
    // Convert time from seconds to hours, minutes, seconds
    const totalSeconds = activity.moving_time;
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    // Calculate pace (minutes per km)
    const paceMinutesPerKm = distanceKm > 0 ? (totalSeconds / 60) / distanceKm : 0;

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
        if (valueConfig.unitType === 'distance') {
          // Convert to appropriate unit
          if (valueConfig.specificUnit === 'km') {
            event.values![valueConfig.id] = distanceKm.toFixed(2);
          } else if (valueConfig.specificUnit === 'miles') {
            event.values![valueConfig.id] = (distanceKm / 1.60934).toFixed(2);
          }
        } else if (valueConfig.unitType === 'duration') {
          // Convert to appropriate unit
          if (valueConfig.specificUnit === 'hours') {
            event.values![valueConfig.id] = (totalSeconds / 3600).toFixed(2);
          } else if (valueConfig.specificUnit === 'minutes') {
            event.values![valueConfig.id] = (totalSeconds / 60).toString();
          } else if (valueConfig.specificUnit === 'seconds') {
            event.values![valueConfig.id] = totalSeconds.toString();
          }
        } else if (valueConfig.unitType === 'speed') {
          // Pace (minutes per km)
          event.values![valueConfig.id] = paceMinutesPerKm.toFixed(2);
        }
      }
    }

    return event;
  }

  // Create running event type
  private async createRunningEventType(): Promise<EventType> {
    const runningType: EventType = {
      id: 'preset_running',
      name: 'Running',
      color: '#FF6B6B',
      icon: '🏃',
      isPreset: true,
      valueConfigs: [
        {
          id: 'preset_running_distance',
          label: 'Distance (km)',
          valueType: 'units',
          unitType: 'distance',
          specificUnit: 'km',
        },
        {
          id: 'preset_running_duration',
          label: 'Duration',
          valueType: 'units',
          unitType: 'duration',
          specificUnit: 'minutes',
        },
        {
          id: 'preset_running_pace',
          label: 'Pace',
          valueType: 'units',
          unitType: 'speed',
          specificUnit: 'min_per_km',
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

