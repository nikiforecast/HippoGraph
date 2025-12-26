import React, {useState, useRef} from 'react';
import {View, StyleSheet, TouchableOpacity, Dimensions, ScrollView, LayoutChangeEvent} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {Text, theme} from '../design-system';
import {Event} from '../types';

const DAY_START_HOUR = 0; // Start of day (midnight)
const DAY_END_HOUR = 24; // End of day (midnight next day)

interface CalendarGridProps {
  currentDate: Date;
  markedDates: {[key: string]: {emoji?: string; count?: number; events?: Event[]}};
  onDayPress: (dateString: string) => void;
  selectedDate?: string | null;
  onPrevMonth?: () => void;
  onNextMonth?: () => void;
  viewMode?: 'monthly' | 'weekly';
  onPrevWeek?: () => void;
  onNextWeek?: () => void;
  getEventTypeName?: (typeId: string) => string;
  getEventTypeEmoji?: (typeId: string) => string;
  getEventEmoji?: (event: Event) => string; // Function to get emoji from event (checks custom value options first)
  getEventTypeColor?: (typeId: string) => string;
  formatTime?: (timestamp: number) => string;
  onToggleViewMode?: () => void;
  onOpenFilter?: () => void;
}

const DAYS_OF_WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const screenWidth = Dimensions.get('window').width;
const screenHeight = Dimensions.get('window').height;
const TIME_LABEL_WIDTH = 50; // Width for time labels column
const cellWidth = screenWidth / 7;
const cellHeight = cellWidth * 1.3; // Make cells 30% taller than they are wide
const weeklyColumnWidth = (screenWidth - TIME_LABEL_WIDTH) / 7; // Adjust for time labels

const CalendarGrid: React.FC<CalendarGridProps> = ({
  currentDate,
  markedDates,
  onDayPress,
  selectedDate,
  onPrevMonth,
  onNextMonth,
  viewMode = 'monthly',
  onPrevWeek,
  onNextWeek,
  getEventTypeName,
  getEventTypeEmoji,
  getEventEmoji,
  getEventTypeColor,
  formatTime,
  onToggleViewMode,
  onOpenFilter,
}) => {
  // State to track the actual available height for the weekly grid
  const [weeklyGridHeight, setWeeklyGridHeight] = useState(screenHeight * 1.5);
  
  // Refs for synchronized scrolling in weekly view
  const timeScrollRef = useRef<ScrollView>(null);
  const eventsScrollRef = useRef<ScrollView>(null);
  
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  
  // Get first day of month
  const firstDay = new Date(year, month, 1);
  const firstDayOfWeek = (firstDay.getDay() + 6) % 7; // Convert Sunday=0 to Monday=0
  
  // Get last day of month
  const lastDay = new Date(year, month + 1, 0);
  const daysInMonth = lastDay.getDate();
  
  // Get days from previous month
  const prevMonth = new Date(year, month, 0);
  const daysInPrevMonth = prevMonth.getDate();
  
  // Get days from next month to fill the grid
  const totalCells = Math.ceil((firstDayOfWeek + daysInMonth) / 7) * 7;
  const daysFromNextMonth = totalCells - (firstDayOfWeek + daysInMonth);
  
  const today = new Date();
  const todayString = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  
  // Build days array with metadata
  const daysArray: Array<{day: number; isCurrentMonth: boolean; isPrevMonth: boolean; isNextMonth: boolean}> = [];
  
  // Previous month days
  for (let i = firstDayOfWeek - 1; i >= 0; i--) {
    const day = daysInPrevMonth - i;
    daysArray.push({day, isCurrentMonth: false, isPrevMonth: true, isNextMonth: false});
  }
  
  // Current month days
  for (let day = 1; day <= daysInMonth; day++) {
    daysArray.push({day, isCurrentMonth: true, isPrevMonth: false, isNextMonth: false});
  }
  
  // Next month days
  for (let day = 1; day <= daysFromNextMonth; day++) {
    daysArray.push({day, isCurrentMonth: false, isPrevMonth: false, isNextMonth: true});
  }
  
  // Group days into weeks
  const weeksData: Array<Array<{day: number; isCurrentMonth: boolean; isPrevMonth: boolean; isNextMonth: boolean}>> = [];
  for (let i = 0; i < daysArray.length; i += 7) {
    weeksData.push(daysArray.slice(i, i + 7));
  }
  const totalWeeks = weeksData.length;
  
  const renderDay = (day: number, isCurrentMonth: boolean, isPrevMonth: boolean, isNextMonth: boolean, dayIndex: number, weekIndex: number) => {
    let date: Date;
    let dateString: string;
    
    if (isPrevMonth) {
      date = new Date(year, month - 1, day);
      const prevYear = month === 0 ? year - 1 : year;
      const prevMonthNum = month === 0 ? 12 : month;
      dateString = `${prevYear}-${String(prevMonthNum).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    } else if (isNextMonth) {
      date = new Date(year, month + 1, day);
      const nextYear = month === 11 ? year + 1 : year;
      const nextMonthNum = month === 11 ? 1 : month + 2;
      dateString = `${nextYear}-${String(nextMonthNum).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    } else {
      date = new Date(year, month, day);
      dateString = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
    
    const isToday = dateString === todayString;
    const isSelected = dateString === selectedDate;
    const hasEvents = markedDates[dateString];
    const isDisabled = !isCurrentMonth;
    
    const isFirstRow = weekIndex === 0;
    const isFirstColumn = dayIndex === 0;
    const isLastRow = weekIndex === totalWeeks - 1;
    const isLastColumn = dayIndex === 6;
    
    return (
      <TouchableOpacity
        key={`${dateString}-${day}`}
        style={[
          styles.dayCell,
          isFirstRow && styles.dayCellFirstRow,
          isLastColumn && styles.dayCellLastColumn,
          isLastRow && styles.dayCellLastRow,
          isSelected && styles.dayCellSelected,
          isToday && !isSelected && styles.dayCellToday,
        ]}
        onPress={() => {
          if (hasEvents && isCurrentMonth) {
            onDayPress(dateString);
          }
        }}
        disabled={isDisabled || !hasEvents}>
        <Text
          style={[
            styles.dayNumber,
            isDisabled && styles.dayTextDisabled,
            isToday && !isSelected && styles.dayTextToday,
            isSelected && styles.dayTextSelected,
          ]}>
          {day}
        </Text>
        {hasEvents && isCurrentMonth && (
          <View style={styles.eventsContainer}>
            {(() => {
              const dayEvents = markedDates[dateString]?.events || [];
              const eventCount = dayEvents.length;
              
              // Sort events by timestamp
              const sortedEvents = [...dayEvents].sort((a, b) => a.timestamp - b.timestamp);
              
              if (eventCount >= 3) {
                // Show count badge for 3+ events
                return (
              <View style={styles.countBadge}>
                    <Text style={styles.countText}>{eventCount}</Text>
                  </View>
                );
              } else {
                // Show up to 2 event circles
                return sortedEvents.slice(0, 2).map((event, index) => {
                  const eventColor = getEventTypeColor ? getEventTypeColor(event.typeId) : theme.colors.primary;
                  // Use getEventEmoji if provided (checks custom value options), otherwise fall back to getEventTypeEmoji
                  const eventEmoji = getEventEmoji 
                    ? getEventEmoji(event)
                    : (getEventTypeEmoji ? getEventTypeEmoji(event.typeId) : '📝');
                  
                  return (
                    <View 
                      key={event.id}
                      style={[
                        styles.dayEmojiCircle,
                        {backgroundColor: eventColor},
                        index > 0 && {marginTop: 4}
                      ]}>
                      <Text style={styles.dayEmoji}>{eventEmoji}</Text>
                    </View>
                  );
                });
              }
            })()}
              </View>
        )}
      </TouchableOpacity>
    );
  };
  
  // Render days with their positions
  const weeks: JSX.Element[][] = [];
  weeksData.forEach((weekData, weekIndex) => {
    const renderedWeek: JSX.Element[] = [];
    weekData.forEach((dayData, dayIndex) => {
      renderedWeek.push(renderDay(dayData.day, dayData.isCurrentMonth, dayData.isPrevMonth, dayData.isNextMonth, dayIndex, weekIndex));
    });
    weeks.push(renderedWeek);
  });
  
  // Get week start (Monday) for current date
  const getWeekStart = (date: Date): Date => {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Adjust when day is Sunday
    return new Date(d.setDate(diff));
  };


  // Render weekly view
  const renderWeeklyView = () => {
    const weekStart = getWeekStart(currentDate);
    const weekDays: Date[] = [];
    
    for (let i = 0; i < 7; i++) {
      const day = new Date(weekStart);
      day.setDate(weekStart.getDate() + i);
      weekDays.push(day);
    }

    const formatDateString = (date: Date): string => {
      return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    };

    const today = new Date();
    const todayString = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);
    
    // Format: "DD - DD Mon YY"
    const startDay = weekStart.getDate();
    const endDay = weekEnd.getDate();
    const month = weekEnd.toLocaleDateString('en-US', {month: 'short'});
    const year = weekEnd.getFullYear().toString().slice(-2);
    const weekLabel = `${startDay} - ${endDay} ${month} ${year}`;

    // Calculate column width (accounting for time labels)
    const columnWidth = weeklyColumnWidth;

    return (
      <View style={styles.weeklyContainer}>
        <View style={styles.header}>
          {onPrevWeek && (
            <TouchableOpacity
              onPress={onPrevWeek}
              style={styles.dateNavButton}>
              <Ionicons name="chevron-back" size={20} color={theme.colors.text} />
            </TouchableOpacity>
          )}
          <Text variant="heading" style={styles.monthText}>{weekLabel}</Text>
          {onNextWeek && (
            <TouchableOpacity
              onPress={onNextWeek}
              style={styles.dateNavButton}>
              <Ionicons name="chevron-forward" size={20} color={theme.colors.text} />
            </TouchableOpacity>
          )}
          {onToggleViewMode && (
            <TouchableOpacity
              onPress={onToggleViewMode}
              style={styles.iconButton}>
              <Ionicons 
                name={viewMode === 'monthly' ? 'calendar-outline' : 'calendar'} 
                size={22} 
                color={theme.colors.text} 
              />
            </TouchableOpacity>
          )}
          {onOpenFilter && (
            <TouchableOpacity
              onPress={onOpenFilter}
              style={styles.iconButton}>
              <Ionicons 
                name="funnel-outline" 
                size={22} 
                color={theme.colors.text} 
              />
            </TouchableOpacity>
          )}
        </View>

        {/* Combined day headers and events grid */}
        <View style={styles.weeklyContentWrapper}>
          {/* Time labels column - scrolls with events */}
          <View style={styles.timeLabelsColumnWrapper}>
            <View style={[styles.timeLabelsHeader, {width: TIME_LABEL_WIDTH}]} />
            <ScrollView 
              ref={timeScrollRef}
              scrollEnabled={false}
              showsVerticalScrollIndicator={false}
              style={styles.weeklyGridScrollContainer}
              contentContainerStyle={{paddingBottom: 120}}>
              <View style={[styles.timeLabelsColumn, {height: weeklyGridHeight}]}>
                {Array.from({length: 12}, (_, i) => i * 2).map(hour => {
                  const yPosition = (hour / 24) * weeklyGridHeight;
                  const label = `${String(hour).padStart(2, '0')}:00`;
                  
                  return (
        <View 
                      key={hour}
                      style={[styles.timeLabel, {top: yPosition}]}>
                      <Text style={styles.timeLabelText}>{label}</Text>
                    </View>
                  );
                })}
              </View>
            </ScrollView>
          </View>

          {/* Day columns with headers and scrollable grid */}
          <View style={styles.daysWrapper}>
            {/* Day headers */}
            <View style={styles.weeklyDayHeadersRow}>
              {weekDays.map((date, dayIndex) => {
            const dateString = formatDateString(date);
            const isToday = dateString === todayString;
            const dayNumber = date.getDate();
            const hasEvents = markedDates[dateString];
            
            return (
              <TouchableOpacity
                    key={dayIndex}
                style={[
                  styles.weeklyDayHeaderColumn,
                      {width: weeklyColumnWidth},
                      dayIndex === 0 && styles.weeklyDayHeaderFirstColumn,
                      dayIndex < 6 && styles.weeklyDayHeaderBorder,
                ]}
                onPress={() => {
                  if (hasEvents) {
                    onDayPress(dateString);
                  }
                }}>
                <Text variant="caption" color="textSecondary" style={styles.weeklyDayName}>
                      {DAYS_OF_WEEK[dayIndex]}
                </Text>
                <View
                  style={[
                    styles.weeklyDayNumberCircle,
                    isToday && styles.weeklyDayNumberCircleToday,
                  ]}>
                  <Text
                    style={[
                      styles.weeklyDayNumberText,
                      isToday && styles.weeklyDayNumberTextToday,
                    ]}>
                    {dayNumber}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

            {/* Events grid - scrollable */}
        <ScrollView 
              ref={eventsScrollRef}
          style={styles.weeklyGridScrollContainer}
              contentContainerStyle={[styles.weeklyGridScrollContent, {minHeight: weeklyGridHeight, paddingBottom: 120}]}
              showsVerticalScrollIndicator={true}
              scrollEventThrottle={1}
              onScroll={(event) => {
                const offsetY = event.nativeEvent.contentOffset.y;
                if (timeScrollRef.current) {
                  timeScrollRef.current.scrollTo({y: offsetY, animated: false});
                }
              }}
              onLayout={(event) => {
                // Measure the scrollview height and set grid height
                const availableHeight = event.nativeEvent.layout.height;
                if (availableHeight > 100) {
                  const optimalGridHeight = availableHeight * 1; // 1x viewport
                  setWeeklyGridHeight(optimalGridHeight);
                }
              }}>
              <View style={[styles.weeklyGrid, {height: weeklyGridHeight, minHeight: weeklyGridHeight}]}>
            {weekDays.map((date, dayIndex) => {
              const dateString = formatDateString(date);
              const dayEvents = markedDates[dateString]?.events || [];
              const isToday = dateString === todayString;
              
              // Sort events by time of day (earliest first)
              const sortedEvents = [...dayEvents].sort((a, b) => {
                const dateA = new Date(a.timestamp);
                const dateB = new Date(b.timestamp);
                return dateA.getTime() - dateB.getTime();
              });
              
              // Calculate position for each event based on time of day
              const getEventPosition = (event: Event): number => {
                const eventDate = new Date(event.timestamp);
                const hours = eventDate.getHours();
                const minutes = eventDate.getMinutes();
                const totalMinutes = hours * 60 + minutes;
                // Position as percentage of day (0 = start of day, 1 = end of day)
                return totalMinutes / (24 * 60);
              };
              
              // Use the dynamic grid height
              const WEEKLY_GRID_HEIGHT = weeklyGridHeight;
              
              return (
                <View
                  key={dateString}
                  style={[
                    styles.weeklyDayColumn,
                    {
                      width: weeklyColumnWidth,
                      height: weeklyGridHeight,
                      minHeight: weeklyGridHeight,
                      flex: 0,
                      flexShrink: 0,
                    },
                    dayIndex === 0 && styles.weeklyDayColumnFirst,
                    dayIndex < 6 && styles.weeklyDayColumnBorder,
                  ]}>
                  {/* Show emojis for events positioned by time */}
                  {sortedEvents.length > 0 && (
                    <View style={[styles.weeklyEventsContainer, {height: weeklyGridHeight}]}>
                      {sortedEvents.map((event) => {
                        const eventTypeEmoji = getEventTypeEmoji ? getEventTypeEmoji(event.typeId) : '';
                        const eventTypeColor = getEventTypeColor ? getEventTypeColor(event.typeId) : theme.colors.primary;
                        const position = getEventPosition(event);
                        const isFuture = event.timestamp > Date.now();
                        const topPosition = position * WEEKLY_GRID_HEIGHT;
                        
                        return (
                          <TouchableOpacity
                            key={event.id}
                            style={{
                              position: 'absolute',
                              top: topPosition - 20, // Center the 40px circle vertically on the time
                              left: '50%',
                              marginLeft: -20, // Center the 40px circle horizontally
                              width: 40,
                              height: 40,
                              borderRadius: 20,
                                backgroundColor: isFuture ? 'transparent' : eventTypeColor,
                                borderWidth: isFuture ? 2 : 0,
                                borderColor: isFuture ? eventTypeColor : 'transparent',
                              alignItems: 'center',
                              justifyContent: 'center',
                              zIndex: 10,
                            }}
                            onPress={() => onDayPress(dateString)}>
                            <Text style={styles.weeklyEventCircleEmoji}>{eventTypeEmoji}</Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  )}
                </View>
              );
            })}
            </View>
            </ScrollView>
          </View>
        </View>
      </View>
    );
  };

  // Format: "Mon YY"
  const monthShort = currentDate.toLocaleDateString('en-US', {month: 'short'});
  const yearShort = currentDate.getFullYear().toString().slice(-2);
  const monthName = `${monthShort} ${yearShort}`;
  
  if (viewMode === 'weekly') {
    return (
      <View style={styles.weeklyWrapper}>
        {renderWeeklyView()}
      </View>
    );
  }
  
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        {onPrevMonth && (
          <TouchableOpacity
            onPress={onPrevMonth}
            style={styles.dateNavButton}>
            <Ionicons name="chevron-back" size={20} color={theme.colors.text} />
          </TouchableOpacity>
        )}
        <Text variant="heading" style={styles.monthText}>{monthName}</Text>
        {onNextMonth && (
          <TouchableOpacity
            onPress={onNextMonth}
            style={styles.dateNavButton}>
            <Ionicons name="chevron-forward" size={20} color={theme.colors.text} />
          </TouchableOpacity>
        )}
        {onToggleViewMode && (
          <TouchableOpacity
            onPress={onToggleViewMode}
            style={styles.iconButton}>
            <Ionicons 
              name={viewMode === 'monthly' ? 'calendar-outline' : 'calendar'} 
              size={22} 
              color={theme.colors.text} 
            />
          </TouchableOpacity>
        )}
        {onOpenFilter && (
          <TouchableOpacity
            onPress={onOpenFilter}
            style={styles.iconButton}>
            <Ionicons 
              name="funnel-outline" 
              size={22} 
              color={theme.colors.text} 
            />
          </TouchableOpacity>
        )}
      </View>
      
      <View style={styles.daysOfWeek}>
        {DAYS_OF_WEEK.map(day => (
          <View key={day} style={styles.dayOfWeekCell}>
            <Text variant="caption" color="textSecondary" style={styles.dayOfWeekText}>
              {day}
            </Text>
          </View>
        ))}
      </View>
      
      <View style={styles.grid}>
        {weeks.map((week, weekIndex) => (
          <View key={weekIndex} style={styles.weekRow}>
            {week.map((day, dayIndex) => day)}
          </View>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  weeklyWrapper: {
    flex: 1,
    minHeight: 0,
    height: '100%',
  },
  container: {
    flex: 1,
    minHeight: 0,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: theme.spacing.xs,
    paddingBottom: theme.spacing.md,
    paddingHorizontal: theme.spacing.sm,
    gap: theme.spacing.xs,
  },
  timeLabelsColumn: {
    position: 'relative',
    width: TIME_LABEL_WIDTH,
  },
  timeLabel: {
    position: 'absolute',
    width: TIME_LABEL_WIDTH,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -6, // Center the text on the hour line
  },
  timeLabelText: {
    fontSize: 10,
    color: theme.colors.textTertiary,
    fontWeight: '500',
    textAlign: 'center',
  },
  navButton: {
    padding: theme.spacing.sm,
  },
  dateNavButton: {
    width: 40,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  iconButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 44,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  monthText: {
    fontSize: 20,
    fontWeight: '600',
    flex: 1,
    textAlign: 'center',
  },
  daysOfWeek: {
    flexDirection: 'row',
    paddingBottom: theme.spacing.sm,
  },
  dayOfWeekCell: {
    width: cellWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayOfWeekText: {
    fontSize: 12,
    fontWeight: '500',
  },
  grid: {
    flex: 1,
    minHeight: 0,
  },
  weekRow: {
    flex: 1,
    flexDirection: 'row',
  },
  dayCell: {
    flex: 1,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.xs,
    position: 'relative',
    minHeight: 80,
    alignItems: 'flex-start',
    justifyContent: 'flex-start',
  },
  dayCellFirstRow: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  dayCellLastColumn: {
    borderRightWidth: 0,
  },
  dayCellLastRow: {
    borderBottomWidth: 0,
  },
  dayCellToday: {
    backgroundColor: theme.colors.primary + '15',
    borderColor: theme.colors.primary,
    borderWidth: 2,
  },
  dayCellSelected: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  dayNumber: {
    fontSize: 14,
    color: theme.colors.text,
    fontWeight: '500',
    lineHeight: 14,
  },
  dayText: {
    fontSize: 16,
    color: theme.colors.text,
    fontWeight: '500',
  },
  dayTextDisabled: {
    color: theme.colors.textTertiary,
    opacity: 0.4,
  },
  dayTextToday: {
    color: theme.colors.primary,
    fontWeight: '600',
  },
  dayTextSelected: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  eventsContainer: {
    position: 'absolute',
    bottom: theme.spacing.xs,
    left: theme.spacing.xs,
    alignItems: 'flex-start',
  },
  dayEmojiCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dayEmoji: {
    fontSize: 16,
  },
  countBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: theme.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  countText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  // Weekly view styles
  weeklyContainer: {
    flex: 1,
    flexDirection: 'column',
    minHeight: 0, // Important for flex to work properly
  },
  weeklyContentWrapper: {
    flex: 1,
    flexDirection: 'row',
  },
  timeLabelsColumnWrapper: {
    width: TIME_LABEL_WIDTH,
    flexDirection: 'column',
  },
  timeLabelsHeader: {
    height: 70, // Height to match day headers
  },
  daysWrapper: {
    flex: 1,
    flexDirection: 'column',
  },
  weeklyDayHeadersRow: {
    flexDirection: 'row',
    height: 70,
  },
  weeklyDayHeaderColumn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.xs,
    paddingHorizontal: 2,
  },
  weeklyDayHeaderFirstColumn: {
    borderLeftWidth: 1,
    borderLeftColor: theme.colors.border,
  },
  weeklyDayHeaderBorder: {
    borderRightWidth: 1,
    borderRightColor: theme.colors.border,
  },
  weeklyDayName: {
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 2,
  },
  weeklyDayNumberCircle: {
    paddingBottom: theme.spacing.xs,
    justifyContent: 'center',
    alignItems: 'center',
  },
  weeklyDayNumberCircleToday: {
    borderBottomWidth: 3,
    borderBottomColor: theme.colors.primary,
  },
  weeklyDayNumberText: {
    fontSize: 16,
    fontWeight: '500',
    color: theme.colors.text,
  },
  weeklyDayNumberTextToday: {
    color: theme.colors.text,
    fontWeight: '600',
  },
  weeklyGridScrollContainer: {
    flex: 1,
    minHeight: 0,
  },
  weeklyGridScrollContent: {
    flexGrow: 1,
  },
  weeklyGrid: {
    flexDirection: 'row',
    overflow: 'visible',
  },
  weeklyDayColumn: {
    position: 'relative',
    overflow: 'visible',
  },
  weeklyDayColumnBorder: {
    borderRightWidth: 1,
    borderRightColor: theme.colors.border,
  },
  weeklyDayColumnFirst: {
    borderLeftWidth: 1,
    borderLeftColor: theme.colors.border,
  },
  weeklyEventsContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  weeklyEventCircle: {
    position: 'absolute',
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -20, // Center horizontally
    left: '50%',
    marginTop: -20, // Center vertically on the position
    zIndex: 10,
    ...theme.shadows.sm,
  },
  weeklyEventCircleEmoji: {
    fontSize: 20,
    lineHeight: 24,
  },
});

export default CalendarGrid;

