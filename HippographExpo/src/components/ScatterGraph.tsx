import React from 'react';
import {View, StyleSheet, Dimensions} from 'react-native';
import {Text, theme} from '../design-system';
import {EventType, Graph, DataSelection} from '../types';

const screenWidth = Dimensions.get('window').width;

interface ScatterDataPoint {
  x: number;
  y: number;
  event: any;
  timestamp: number;
}

interface ScatterGraphProps {
  scatterData: ScatterDataPoint[];
  graph: Graph;
  eventTypes: EventType[];
  styles: any; // Styles from GraphScreen
}

const ScatterGraph: React.FC<ScatterGraphProps> = ({
  scatterData,
  graph,
  eventTypes,
  styles: graphStyles,
}) => {
  if (scatterData.length === 0) {
    return (
      <View style={graphStyles.emptyChart}>
        <Text variant="body" color="textSecondary">No matching events with both values</Text>
      </View>
    );
  }

  // Calculate ranges
  const xValues = scatterData.map(d => d.x);
  const yValues = scatterData.map(d => d.y);
  const minX = Math.min(...xValues);
  const maxX = Math.max(...xValues);
  const minY = Math.min(...yValues);
  const maxY = Math.max(...yValues);
  
  const xRange = maxX - minX || 1;
  const yRange = maxY - minY || 1;
  
  const chartWidth = screenWidth - theme.spacing.md * 4 - theme.spacing.lg * 2;
  const chartHeight = 250;
  const padding = 40; // Space for axes
  const yAxisLabelWidth = 30; // Width for y-axis label
  
  const plotWidth = chartWidth - padding;
  const plotHeight = chartHeight - padding;

  return (
    <View style={graphStyles.chartContainer}>
      <View style={graphStyles.barChartWithAxes}>
        {/* Y-axis title */}
        <View style={[graphStyles.yAxisTitleContainer, {height: chartHeight}]}>
          <Text style={graphStyles.yAxisTitle} numberOfLines={2}>
            {graph.dataSelection2?.label || ''}
          </Text>
        </View>
        <View style={{flex: 1}}>
          <View style={[graphStyles.scatterPlot, {width: chartWidth - yAxisLabelWidth, height: chartHeight}]}>
            {/* Y axis */}
            <View style={[graphStyles.scatterAxis, {left: padding, top: 0, height: plotHeight, width: 1}]} />
            {/* X axis */}
            <View style={[graphStyles.scatterAxis, {left: padding, bottom: padding, width: plotWidth, height: 1}]} />
            
            {/* Data points */}
            {scatterData.map((point, index) => {
              const x = padding + ((point.x - minX) / xRange) * plotWidth;
              const y = plotHeight - ((point.y - minY) / yRange) * plotHeight;
              const eventType = eventTypes.find(t => t.id === point.event.typeId);
              const color = eventType?.color || theme.colors.primary;
              
              return (
                <View
                  key={index}
                  style={[
                    graphStyles.scatterPoint,
                    {
                      left: x - 4,
                      top: y - 4,
                      backgroundColor: color,
                    },
                  ]}
                />
              );
            })}
            
            {/* X-axis title - centered below x-axis */}
            <View style={{position: 'absolute', bottom: 0, left: 0, right: 0, alignItems: 'center', paddingBottom: 5}}>
              <Text style={graphStyles.xAxisTitle} numberOfLines={2}>
                {graph.dataSelection1?.label || ''}
              </Text>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
};

export default ScatterGraph;

