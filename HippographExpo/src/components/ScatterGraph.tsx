import React from 'react';
import {View, StyleSheet, Dimensions} from 'react-native';
import {Text, theme} from '../design-system';
import {EventType, Graph, DataSelection} from '../types';
import {SPECIFIC_UNITS, getShortUnitLabel} from '../constants/unitConstants';
import {TIME_OF_DAY_CONFIG_ID} from '../constants/specialValueConfigs';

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
  
  // Get unit labels for axis titles
  const getUnitLabel = (dataSelection: DataSelection | undefined): string | undefined => {
    if (!dataSelection?.valueConfigId) return undefined;
    
    const isTimeOfDay = dataSelection.valueConfigId === TIME_OF_DAY_CONFIG_ID;
    if (isTimeOfDay) {
      return 'hours';
    }
    
    const eventType = eventTypes.find(t => t.id === dataSelection.eventTypeId);
    const valueConfig = eventType?.valueConfigs?.find(c => c.id === dataSelection.valueConfigId);
    if (valueConfig?.valueType === 'units' && valueConfig.unitType && valueConfig.specificUnit) {
      return getShortUnitLabel(valueConfig.unitType, valueConfig.specificUnit);
    }
    return undefined;
  };
  
  const xAxisUnitLabel = getUnitLabel(graph.dataSelection1);
  const yAxisUnitLabel = getUnitLabel(graph.dataSelection2);
  
  // Format axis titles with unit labels
  const formatAxisTitle = (label: string | undefined, unitLabel: string | undefined): string => {
    if (!label) return '';
    if (unitLabel) {
      return `${label} (${unitLabel})`;
    }
    return label;
  };
  
  const xAxisTitle = formatAxisTitle(graph.dataSelection1?.label, xAxisUnitLabel);
  const yAxisTitle = formatAxisTitle(graph.dataSelection2?.label, yAxisUnitLabel);
  
  const chartWidth = screenWidth - theme.spacing.md * 4 - theme.spacing.lg * 2;
  const chartHeight = 250;
  const yAxisLabelWidth = 40; // Width for y-axis labels
  const xAxisLabelHeight = 30; // Height for x-axis labels
  const xAxisTitleHeight = 20; // Height for x-axis title (reduced to minimize gap)
  
  const plotWidth = chartWidth - yAxisLabelWidth;
  const plotHeight = chartHeight - xAxisLabelHeight - xAxisTitleHeight;
  
  // Generate Y-axis tick values
  const numYTicks = 5;
  const yTicks: number[] = [];
  for (let i = numYTicks; i >= 0; i--) {
    const tickValue = minY + (yRange / numYTicks) * i;
    yTicks.push(tickValue);
  }
  
  // Generate X-axis tick values
  const numXTicks = 5;
  const xTicks: number[] = [];
  for (let i = 0; i <= numXTicks; i++) {
    const tickValue = minX + (xRange / numXTicks) * i;
    xTicks.push(tickValue);
  }

  return (
    <View style={graphStyles.chartContainer}>
      <View style={graphStyles.barChartWithAxes}>
        {/* Y-axis title - vertically centered, no extra padding */}
        <View style={[graphStyles.yAxisTitleContainer, {height: chartHeight - xAxisTitleHeight, justifyContent: 'center', paddingTop: 0, paddingRight: 0}]}>
          <Text style={[graphStyles.yAxisTitle, {width: chartHeight - xAxisTitleHeight}]} numberOfLines={2}>
            {yAxisTitle}
          </Text>
        </View>
        <View style={{flex: 1}}>
          <View style={[graphStyles.scatterPlot, {width: chartWidth - yAxisLabelWidth, height: chartHeight - xAxisTitleHeight}]}>
            {/* Y-axis labels */}
            <View style={{position: 'absolute', left: 0, top: 0, bottom: xAxisLabelHeight, width: yAxisLabelWidth}}>
              {yTicks.map((tick, index) => {
                const yPosition = plotHeight - ((tick - minY) / yRange) * plotHeight;
                const isYTimeOfDay = graph.dataSelection2?.valueConfigId === TIME_OF_DAY_CONFIG_ID;
                return (
                  <Text
                    key={index}
                    style={[
                      graphStyles.scatterAxisLabel,
                      {
                        position: 'absolute',
                        right: theme.spacing.xs,
                        top: yPosition - 6, // Center the label on the tick
                        fontSize: 10,
                      }
                    ]}
                  >
                    {isYTimeOfDay ? (() => {
                      // Format as 24-hour time (HH:00)
                      const hours = Math.floor(tick);
                      return `${hours.toString().padStart(2, '0')}:00`;
                    })() : tick.toFixed(1)}
                  </Text>
                );
              })}
            </View>
            
            {/* Y axis line - starts at the intersection point with X-axis */}
            <View style={[graphStyles.scatterAxis, {left: yAxisLabelWidth, bottom: xAxisLabelHeight, height: plotHeight, width: 1}]} />
            {/* X axis line - starts at the intersection point with Y-axis */}
            <View style={[graphStyles.scatterAxis, {left: yAxisLabelWidth, bottom: xAxisLabelHeight, width: plotWidth, height: 1}]} />
            
            {/* X-axis labels */}
            <View style={{position: 'absolute', left: yAxisLabelWidth, right: 0, bottom: 0, height: xAxisLabelHeight}}>
              {xTicks.map((tick, index) => {
                const xPosition = ((tick - minX) / xRange) * plotWidth;
                return (
                  <Text
                    key={index}
                    style={[
                      graphStyles.scatterAxisLabel,
                      {
                        position: 'absolute',
                        left: xPosition - 15, // Center the label on the tick
                        bottom: 0,
                        fontSize: 10,
                        textAlign: 'center',
                        width: 30,
                      }
                    ]}
                  >
                    {tick.toFixed(1)}
                  </Text>
                );
              })}
            </View>
            
            {/* Data points */}
            {scatterData.map((point, index) => {
              const x = yAxisLabelWidth + ((point.x - minX) / xRange) * plotWidth;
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
          </View>
          {/* X-axis title - positioned below the chart, aligned with x-axis plot area */}
          <View style={{width: plotWidth, marginLeft: yAxisLabelWidth, alignItems: 'center', justifyContent: 'center', height: xAxisTitleHeight, paddingTop: 0, marginTop: 0, paddingBottom: 0}}>
            <Text style={graphStyles.xAxisTitle} numberOfLines={2}>
              {xAxisTitle}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
};

export default ScatterGraph;

