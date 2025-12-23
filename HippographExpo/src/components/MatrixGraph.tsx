import React from 'react';
import {View, StyleSheet, ScrollView, Dimensions} from 'react-native';
import {Text, theme} from '../design-system';
import {Graph} from '../types';

const screenWidth = Dimensions.get('window').width;

interface MatrixDataPoint {
  category1: string;
  category2: string;
  count: number;
}

interface MatrixGraphProps {
  matrixData: MatrixDataPoint[];
  graph: Graph;
  styles: any; // Styles from GraphScreen
}

const MatrixGraph: React.FC<MatrixGraphProps> = ({
  matrixData,
  graph,
  styles: graphStyles,
}) => {
  if (matrixData.length === 0) {
    return (
      <View style={graphStyles.emptyChart}>
        <Text variant="body" color="textSecondary">No overlapping data</Text>
      </View>
    );
  }

  // Get unique categories for each dimension
  // Sort categories1 and reverse so lower values (e.g., 1) are at bottom, higher (e.g., 5) at top
  const categories1 = Array.from(new Set(matrixData.map(d => d.category1))).sort().reverse();
  const categories2 = Array.from(new Set(matrixData.map(d => d.category2))).sort();
  
  const maxCount = Math.max(...matrixData.map(d => d.count), 1);
  
  // Create a lookup map for quick access
  const dataMap: {[key: string]: number} = {};
  matrixData.forEach(d => {
    dataMap[`${d.category1}|||${d.category2}`] = d.count;
  });

  // Calculate dimensions to fit in card
  const wrapperPadding = theme.spacing.md * 2; // Left and right padding from wrapper
  const cardMargin = theme.spacing.md * 2; // Left and right margins from card
  const cardPadding = theme.spacing.md * 2; // Left and right padding from card
  const yAxisTitleWidth = 30; // Width for y-axis title
  const availableWidth = screenWidth - wrapperPadding - cardMargin - cardPadding - yAxisTitleWidth;
  
  const cellSize = Math.min(60, Math.floor(availableWidth / (categories2.length + 1)) - 2);
  const maxMatrixHeight = 300; // Max height for matrix to fit in card
  const xAxisTitleHeight = 30; // Height for x-axis title
  
  // Get axis titles
  const yAxisTitle = graph.dataSelection1?.label || '';
  const xAxisTitle = graph.dataSelection2?.label || '';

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
                {categories1.map((cat1, rowIndex) => (
                  <View key={rowIndex} style={styles.matrixRow}>
                    <View style={[styles.matrixCell, {width: cellSize, height: cellSize}]}>
                      <Text style={styles.matrixHeaderText} numberOfLines={2}>
                        {cat1}
                      </Text>
                    </View>
                    {categories2.map((cat2, colIndex) => {
                      const count = dataMap[`${cat1}|||${cat2}`] || 0;
                      const intensity = count / maxCount;
                      const backgroundColor = `rgba(99, 102, 241, ${intensity})`;
                      
                      return (
                        <View 
                          key={colIndex} 
                          style={[
                            styles.matrixCell, 
                            {width: cellSize, height: cellSize, backgroundColor}
                          ]}
                        >
                          {count > 0 && (
                            <Text style={styles.matrixCellText}>{count}</Text>
                          )}
                        </View>
                      );
                    })}
                  </View>
                ))}
                
                {/* Footer row with x-axis categories */}
                <View style={styles.matrixRow}>
                  <View style={[styles.matrixCell, {width: cellSize, height: cellSize}]} />
                  {categories2.map((cat2, index) => (
                    <View key={index} style={[styles.matrixCell, {width: cellSize, height: cellSize}]}>
                      <Text style={styles.matrixHeaderText} numberOfLines={2}>
                        {cat2}
                      </Text>
                    </View>
                  ))}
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
    borderWidth: 1,
    borderColor: theme.colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.xs,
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

