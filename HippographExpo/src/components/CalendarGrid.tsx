import React from 'react';
import {View, StyleSheet, TouchableOpacity, Dimensions, ScrollView} from 'react-native';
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
  getEventTypeColor?: (typeId: string) => string;
  formatTime?: (timestamp: number) => string;
}

const DAYS_OF_WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const screenWidth = Dimensions.get('window').width;
const cellWidth = screenWidth / 7;
const cellHeight = cellWidth * 1.3; // Make cells 30% taller than they are wide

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
  getEventTypeColor,
  formatTime,
}) => {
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
            styles.dayText,
            isDisabled && styles.dayTextDisabled,
            isToday && !isSelected && styles.dayTextToday,
            isSelected && styles.dayTextSelected,
          ]}>
          {day}
        </Text>
        {hasEvents && isCurrentMonth && (
          <>
            {markedDates[dateString]?.count ? (
              <View style={styles.countBadge}>
                <Text style={styles.countText}>
                  {markedDates[dateString].count}
                </Text>
              </View>
            ) : (
              <Text style={styles.dayEmoji}>
                {markedDates[dateString]?.emoji}
              </Text>
            )}
          </>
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
    const weekLabel = weekStart.getMonth() === weekEnd.getMonth()
      ? `${weekStart.toLocaleDateString('en-US', {month: 'long', day: 'numeric'})} - ${weekEnd.toLocaleDateString('en-US', {day: 'numeric', year: 'numeric'})}`
      : `${weekStart.toLocaleDateString('en-US', {month: 'short', day: 'numeric'})} - ${weekEnd.toLocaleDateString('en-US', {month: 'short', day: 'numeric', year: 'numeric'})}`;

    // Calculate column width
    const columnWidth = screenWidth / 7;

    return (
      <View style={styles.weeklyContainer}>
        <View style={styles.header}>
          {onPrevWeek && (
            <TouchableOpacity
              onPress={onPrevWeek}
              style={styles.navButton}>
              <Ionicons name="chevron-back" size={20} color={theme.colors.primary} />
            </TouchableOpacity>
          )}
          <Text variant="heading" style={styles.monthText}>{weekLabel}</Text>
          {onNextWeek && (
            <TouchableOpacity
              onPress={onNextWeek}
              style={styles.navButton}>
              <Ionicons name="chevron-forward" size={20} color={theme.colors.primary} />
            </TouchableOpacity>
          )}
        </View>

        {/* Day headers row */}
        <View style={styles.weeklyDayHeadersRow}>
          {DAYS_OF_WEEK.map((day, index) => {
            const date = weekDays[index];
            const dateString = formatDateString(date);
            const isToday = dateString === todayString;
            const dayNumber = date.getDate();
            const hasEvents = markedDates[dateString];
            
            return (
              <TouchableOpacity
                key={day}
                style={[
                  styles.weeklyDayHeaderColumn,
                  {width: columnWidth},
                  isToday && styles.weeklyDayHeaderToday,
                ]}
                onPress={() => {
                  if (hasEvents) {
                    onDayPress(dateString);
                  }
                }}>
                <Text variant="caption" color="textSecondary" style={styles.weeklyDayName}>
                  {day}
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

        {/* Events grid - columns for each day */}
        <View style={styles.weeklyGridContainer}>
          <View style={styles.weeklyGrid}>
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
              
              return (
                <View
                  key={dateString}
                  style={[
                    styles.weeklyDayColumn,
                    {width: columnWidth},
                    dayIndex < 6 && styles.weeklyDayColumnBorder,
                    isToday && styles.weeklyDayColumnToday,
                  ]}>
                  {/* Show emojis for events positioned by time */}
                  {sortedEvents.length > 0 ? (
                    <View style={styles.weeklyEventsContainer}>
                      {sortedEvents.map((event, eventIndex) => {
                        const eventTypeEmoji = getEventTypeEmoji ? getEventTypeEmoji(event.typeId) : '';
                        const eventTypeColor = getEventTypeColor ? getEventTypeColor(event.typeId) : theme.colors.primary;
                        const position = getEventPosition(event);
                        const isFuture = event.timestamp > Date.now();
                        
                        return (
                          <TouchableOpacity
                            key={event.id}
                            style={[
                              styles.weeklyEventCircle,
                              {
                                top: `${position * 100}%`,
                                backgroundColor: isFuture ? 'transparent' : eventTypeColor,
                                borderWidth: isFuture ? 2 : 0,
                                borderColor: isFuture ? eventTypeColor : 'transparent',
                              },
                            ]}
                            onPress={() => onDayPress(dateString)}>
                            <Text style={styles.weeklyEventCircleEmoji}>{eventTypeEmoji}</Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>
        </View>
      </View>
    );
  };

  const monthName = currentDate.toLocaleDateString('en-US', {month: 'long', year: 'numeric'});
  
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
            style={styles.navButton}>
            <Ionicons name="chevron-back" size={20} color={theme.colors.primary} />
          </TouchableOpacity>
        )}
        <Text variant="heading" style={styles.monthText}>{monthName}</Text>
        {onNextMonth && (
          <TouchableOpacity
            onPress={onNextMonth}
            style={styles.navButton}>
            <Ionicons name="chevron-forward" size={20} color={theme.colors.primary} />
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
  },
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: theme.spacing.xs,
    paddingBottom: theme.spacing.sm,
    paddingHorizontal: theme.spacing.sm,
  },
  navButton: {
    padding: theme.spacing.sm,
  },
  monthText: {
    fontSize: 20,
    fontWeight: '600',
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
  },
  weekRow: {
    flexDirection: 'row',
  },
  dayCell: {
    width: cellWidth,
    height: cellHeight,
    minHeight: 80,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    justifyContent: 'flex-start',
    alignItems: 'center',
    paddingTop: theme.spacing.xs,
    position: 'relative',
  },
  dayCellFirstRow: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  dayCellLastColumn: {
    borderRightWidth: 0,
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
  dayEmoji: {
    position: 'absolute',
    bottom: 4,
    fontSize: 18,
  },
  countBadge: {
    position: 'absolute',
    bottom: 4,
    width: 24,
    height: 24,
    borderRadius: 12,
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
  weeklyDayHeadersRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    paddingBottom: theme.spacing.sm,
  },
  weeklyDayHeaderColumn: {
    alignItems: 'center',
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.xs,
  },
  weeklyDayHeaderToday: {
    backgroundColor: theme.colors.primary + '10',
  },
  weeklyDayName: {
    fontSize: 12,
    fontWeight: '500',
    marginBottom: theme.spacing.xs,
  },
  weeklyDayNumberCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
  },
  weeklyDayNumberCircleToday: {
    backgroundColor: theme.colors.primary,
  },
  weeklyDayNumberText: {
    fontSize: 16,
    fontWeight: '500',
    color: theme.colors.text,
  },
  weeklyDayNumberTextToday: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  weeklyGridContainer: {
    flex: 1,
    minHeight: 0, // Important for flex to work properly
  },
  weeklyGrid: {
    flexDirection: 'row',
    flex: 1,
    minHeight: 0,
  },
  weeklyDayColumn: {
    flex: 1,
    alignSelf: 'stretch',
    borderRightWidth: 1,
    borderRightColor: theme.colors.border,
    minHeight: 0, // Important for flex to work properly
    position: 'relative',
  },
  weeklyDayColumnBorder: {
    borderRightWidth: 1,
  },
  weeklyDayColumnToday: {
    backgroundColor: theme.colors.primary + '05',
  },
  weeklyEventsContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: theme.spacing.xs,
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
    ...theme.shadows.sm,
  },
  weeklyEventCircleEmoji: {
    fontSize: 20,
    lineHeight: 24,
  },
});

export default CalendarGrid;

