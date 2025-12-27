import React from 'react';
import {View, StyleSheet, ScrollView, Dimensions} from 'react-native';
import {Text, theme} from '../design-system';
import {Graph, EventType, DataSelection} from '../types';
import {DAY_OF_WEEK_CONFIG_ID, getAllDaysOfWeek} from '../constants/specialValueConfigs';

const screenWidth = Dimensions.get('window').width;

interface MatrixDataPoint {
  category1: string;
  category2: string;
  count: number;
}

interface MatrixGraphProps {
  matrixData: MatrixDataPoint[];
  graph: Graph;
  eventTypes: EventType[];
  styles: any; // Styles from GraphScreen
}

// Helper function to get all possible categories (same as in GraphScreen)
const getAllPossibleCategories = (categoricalSelection: DataSelection, eventTypes: EventType[]): string[] => {
  if (!categoricalSelection.valueConfigId) {
    // Parent event type - return empty array (can't determine all possible categories)
    return [];
  }
  
  // Handle special day of week config
  if (categoricalSelection.valueConfigId === DAY_OF_WEEK_CONFIG_ID) {
    return getAllDaysOfWeek();
  }
  
  const eventType = eventTypes.find(t => t.id === categoricalSelection.eventTypeId);
  if (!eventType) return [];
  
  const valueConfig = eventType.valueConfigs?.find(c => c.id === categoricalSelection.valueConfigId);
  if (!valueConfig) return [];
  
  // Get all possible categories based on value config type
  if (valueConfig.valueType === 'rating') {
    if (valueConfig.ratingSubType === 'stars') {
      return ['1', '2', '3', '4', '5'];
    } else if (valueConfig.ratingSubType === 'numbers') {
      return ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'];
    } else if (valueConfig.ratingSubType === 'levels') {
      return ['very_low', 'low', 'medium', 'high', 'very_high'];
    }
  } else if (valueConfig.valueType === 'traffic_lights') {
    return ['red', 'amber', 'green'];
  } else if (valueConfig.valueType === 'custom' && valueConfig.customValueConfig?.options) {
    return valueConfig.customValueConfig.options.map(opt => opt.label);
  }
  
  return [];
};

// Helper function to format day of week to 2 characters
const formatDayOfWeek = (category: string, isDayOfWeek: boolean): string => {
  if (!isDayOfWeek) return category;
  
  const dayMap: {[key: string]: string} = {
    'Monday': 'Mo',
    'Tuesday': 'Tu',
    'Wednesday': 'We',
    'Thursday': 'Th',
    'Friday': 'Fr',
    'Saturday': 'Sa',
    'Sunday': 'Su',
  };
  
  return dayMap[category] || category;
};

// Helper function to sort categories
const sortCategories = (a: string, b: string): number => {
  // Try to parse as numbers first
  const aNum = parseFloat(a);
  const bNum = parseFloat(b);
  
  if (!isNaN(aNum) && !isNaN(bNum)) {
    return aNum - bNum; // Numeric sort
  }
  
  // For days of week, use Monday-Sunday order
  const dayOrder: {[key: string]: number} = {
    'Monday': 1,
    'Tuesday': 2,
    'Wednesday': 3,
    'Thursday': 4,
    'Friday': 5,
    'Saturday': 6,
    'Sunday': 7,
  };
  
  if (dayOrder[a] !== undefined && dayOrder[b] !== undefined) {
    return dayOrder[a] - dayOrder[b];
  }
  
  // For levels, use predefined order
  const levelOrder: {[key: string]: number} = {
    'very_low': 1,
    'low': 2,
    'medium': 3,
    'high': 4,
    'very_high': 5,
  };
  
  if (levelOrder[a] !== undefined && levelOrder[b] !== undefined) {
    return levelOrder[a] - levelOrder[b];
  }
  
  // For traffic lights, use predefined order
  const trafficLightOrder: {[key: string]: number} = {
    'red': 1,
    'amber': 2,
    'green': 3,
  };
  
  if (trafficLightOrder[a] !== undefined && trafficLightOrder[b] !== undefined) {
    return trafficLightOrder[a] - trafficLightOrder[b];
  }
  
  // Default to alphabetical
  return a.localeCompare(b);
};

const MatrixGraph: React.FC<MatrixGraphProps> = ({
  matrixData,
  graph,
  eventTypes,
  styles: graphStyles,
}) => {
  if (matrixData.length === 0) {
    return (
      <View style={graphStyles.emptyChart}>
        <Text variant="body" color="textSecondary">No overlapping data</Text>
      </View>
    );
  }

  // Get all possible categories for both selections
  const allCategories1 = graph.dataSelection1 ? getAllPossibleCategories(graph.dataSelection1, eventTypes) : [];
  const allCategories2 = graph.dataSelection2 ? getAllPossibleCategories(graph.dataSelection2, eventTypes) : [];
  
  // Use all possible categories if available, otherwise fall back to categories from data
  // Sort categories1 and reverse so lower values (e.g., 1) are at bottom, higher (e.g., 5) at top
  const categories1 = allCategories1.length > 0 
    ? [...allCategories1].sort(sortCategories).reverse()
    : Array.from(new Set(matrixData.map(d => d.category1))).sort().reverse();
  const categories2 = allCategories2.length > 0
    ? [...allCategories2].sort(sortCategories)
    : Array.from(new Set(matrixData.map(d => d.category2))).sort();
  
  const maxCount = Math.max(...matrixData.map(d => d.count), 1);
  
  // Create a lookup map for quick access
  const dataMap: {[key: string]: number} = {};
  matrixData.forEach(d => {
    dataMap[`${d.category1}|||${d.category2}`] = d.count;
  });

  // Calculate dimensions to fit in card - making it slightly wider
  const wrapperPadding = theme.spacing.md * 1.5; // Left and right padding from wrapper (reduced)
  const cardMargin = theme.spacing.md * 1.5; // Left and right margins from card (reduced)
  const cardPadding = theme.spacing.md * 1.5; // Left and right padding from card (reduced)
  const yAxisTitleWidth = 30; // Width for y-axis title
  const spacingBuffer = theme.spacing.xs * 0.5; // Reduced spacing buffer for wider matrix
  const availableWidth = screenWidth - wrapperPadding - cardMargin - cardPadding - yAxisTitleWidth - spacingBuffer;
  
  // Increased max cell size and reduced spacing for wider cells
  const cellSize = Math.min(65, Math.floor(availableWidth / (categories2.length + 1)) - 1);
  const maxMatrixHeight = 300; // Max height for matrix to fit in card
  const xAxisTitleHeight = 30; // Height for x-axis title
  
  // Get axis titles
  const yAxisTitle = graph.dataSelection1?.label || '';
  const xAxisTitle = graph.dataSelection2?.label || '';
  
  // Check if selections are day of week
  const isSelection1DayOfWeek = graph.dataSelection1?.valueConfigId === DAY_OF_WEEK_CONFIG_ID;
  const isSelection2DayOfWeek = graph.dataSelection2?.valueConfigId === DAY_OF_WEEK_CONFIG_ID;

  return (
    <View style={graphStyles.chartContainer}>
      <View style={styles.matrixWithAxes}>
        {/* Y-axis title */}
        <View style={[styles.yAxisTitleContainer, {height: maxMatrixHeight + xAxisTitleHeight}]}>
          <Text style={styles.yAxisTitle} numberOfLines={2}>
            {yAxisTitle}
          </Text>
        </View>
        
        {/* Matrix and x-axis */}
        <View style={styles.matrixContent}>
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            style={styles.matrixScrollView}
          >
            <ScrollView 
              style={{maxHeight: maxMatrixHeight}}
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.matrixContainer}>
                {/* Data rows */}
                {categories1.map((cat1, rowIndex) => {
                  const isLastRow = rowIndex === categories1.length - 1;
                  return (
                    <View key={rowIndex} style={styles.matrixRow}>
                      <View style={[
                        styles.matrixCell, 
                        {width: cellSize, height: cellSize},
                        isLastRow && styles.matrixCellLastRow
                      ]}>
                        <Text style={styles.matrixHeaderText} numberOfLines={2}>
                          {formatDayOfWeek(cat1, isSelection1DayOfWeek)}
                        </Text>
                      </View>
                    {categories2.map((cat2, colIndex) => {
                      const count = dataMap[`${cat1}|||${cat2}`] || 0;
                      const intensity = count / maxCount;
                      const backgroundColor = `rgba(99, 102, 241, ${intensity})`;
                      const isLastColumn = colIndex === categories2.length - 1;
                      
                      return (
                        <View 
                          key={colIndex} 
                          style={[
                            styles.matrixCell, 
                            {width: cellSize, height: cellSize, backgroundColor},
                            isLastColumn && styles.matrixCellLastColumn
                          ]}
                        >
                          {count > 0 && (
                            <Text style={styles.matrixCellText}>{count}</Text>
                          )}
                        </View>
                      );
                    })}
                  </View>
                  );
                })}
                
                {/* Footer row with x-axis categories */}
                <View style={styles.matrixRow}>
                  <View style={[styles.matrixCell, styles.matrixCellLastRow, {width: cellSize, height: cellSize}]} />
                  {categories2.map((cat2, index) => {
                    const isLastColumn = index === categories2.length - 1;
                    return (
                      <View 
                        key={index} 
                        style={[
                          styles.matrixCell, 
                          styles.matrixCellLastRow,
                          {width: cellSize, height: cellSize},
                          isLastColumn && styles.matrixCellLastColumn
                        ]}>
                        <Text style={styles.matrixHeaderText} numberOfLines={2}>
                          {formatDayOfWeek(cat2, isSelection2DayOfWeek)}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              </View>
            </ScrollView>
          </ScrollView>
          
          {/* X-axis title */}
          <View style={styles.xAxisTitleContainer}>
            <Text style={styles.xAxisTitle} numberOfLines={2}>
              {xAxisTitle}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  matrixWithAxes: {
    flexDirection: 'row',
  },
  yAxisTitleContainer: {
    width: 30,
    paddingRight: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  yAxisTitle: {
    fontSize: 11,
    color: theme.colors.text,
    fontWeight: theme.typography.fontWeight.semibold,
    textAlign: 'center',
    transform: [{rotate: '-90deg'}],
    width: 280,
  },
  matrixContent: {
    flex: 1,
  },
  matrixScrollView: {
    flexGrow: 0,
  },
  matrixContainer: {
    paddingTop: theme.spacing.md,
    paddingBottom: 0,
  },
  matrixRow: {
    flexDirection: 'row',
  },
  matrixCell: {
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderBottomWidth: 0,
    borderRightWidth: 0,
    borderColor: theme.colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.xs,
  },
  matrixCellLastColumn: {
    borderRightWidth: 1,
  },
  matrixCellLastRow: {
    borderBottomWidth: 1,
  },
  matrixHeaderText: {
    fontSize: 10,
    color: theme.colors.text,
    fontWeight: theme.typography.fontWeight.semibold,
    textAlign: 'center',
  },
  matrixCellText: {
    fontSize: 12,
    color: '#FFFFFF',
    fontWeight: theme.typography.fontWeight.bold,
  },
  xAxisTitleContainer: {
    paddingTop: theme.spacing.xs,
    paddingLeft: theme.spacing.xs,
    alignItems: 'center',
    paddingBottom: 0,
  },
  xAxisTitle: {
    fontSize: 11,
    color: theme.colors.text,
    fontWeight: theme.typography.fontWeight.semibold,
    textAlign: 'center',
  },
});

export default MatrixGraph;

