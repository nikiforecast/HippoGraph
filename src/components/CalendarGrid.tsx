import React from 'react';
import {View, StyleSheet, TouchableOpacity, Dimensions} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {Text, theme} from '../design-system';

interface CalendarGridProps {
  currentDate: Date;
  markedDates: {[key: string]: {emoji?: string; count?: number}};
  onDayPress: (dateString: string) => void;
  selectedDate?: string | null;
  onPrevMonth?: () => void;
  onNextMonth?: () => void;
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
  
  const monthName = currentDate.toLocaleDateString('en-US', {month: 'long', year: 'numeric'});
  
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
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  navButton: {
    padding: theme.spacing.xs,
  },
  monthText: {
    fontSize: 20,
    fontWeight: '600',
    flex: 0,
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
});

export default CalendarGrid;

