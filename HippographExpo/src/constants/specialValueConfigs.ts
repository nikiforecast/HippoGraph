// Special value config IDs that are automatically available for all event types
// These are derived from the event timestamp, not stored in event.values

export const DAY_OF_WEEK_CONFIG_ID = '__day_of_week__';
export const TIME_OF_DAY_CONFIG_ID = '__time_of_day__';

// Helper function to get day of week from timestamp
export const getDayOfWeek = (timestamp: number): string => {
  const date = new Date(timestamp);
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return days[date.getDay()];
};

// Helper function to get time of day as decimal hours from timestamp
// Uses the exact same timezone logic as formatTime to ensure consistency with displayed time
// This ensures the graph shows the same time as what's displayed in the event list
export const getTimeOfDay = (timestamp: number): number => {
  const date = new Date(timestamp);
  
  // Use toLocaleTimeString with the same options as formatTime, then parse it
  // This ensures we get the exact same time that's displayed in the UI
  const timeString = date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
  
  // Parse the time string (e.g., "8:38 AM" or "11:45 PM")
  const match = timeString.match(/(\d+):(\d+)\s*(AM|PM)/i);
  if (!match) {
    // Fallback to getHours/getMinutes if parsing fails
    const hours = date.getHours();
    const minutes = date.getMinutes();
    return hours + (minutes / 60);
  }
  
  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const isPM = match[3].toUpperCase() === 'PM';
  
  // Convert to 24-hour format
  if (isPM && hours !== 12) {
    hours += 12;
  } else if (!isPM && hours === 12) {
    hours = 0;
  }
  
  const decimalHours = hours + (minutes / 60);
  
  // #region agent log
  fetch('http://127.0.0.1:7243/ingest/4b07504c-5d8f-47b9-9099-eb50a0bb998a',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'specialValueConfigs.ts:35',message:'getTimeOfDay calculation from parsed time string',data:{timestamp,dateISO:date.toISOString(),timeString,hours,minutes,decimalHours,parsedHours24:hours},timestamp:Date.now(),sessionId:'debug-session',runId:'run2',hypothesisId:'A'})}).catch(()=>{});
  // #endregion
  
  return decimalHours;
};

// Get all possible days of week (Monday-Sunday order)
export const getAllDaysOfWeek = (): string[] => {
  return ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
};

