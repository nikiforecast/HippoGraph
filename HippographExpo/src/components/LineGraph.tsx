import React from 'react';
import {View, StyleSheet, Dimensions} from 'react-native';
import {Text, theme} from '../design-system';
import {EventType, DataSelection} from '../types';
import {SPECIFIC_UNITS} from '../constants/unitConstants';

const screenWidth = Dimensions.get('window').width;

interface DataPoint {
  date: string;
  dayLabel: string;
  unitValue?: number;
}

interface LineGraphProps {
  graphData: DataPoint[];
  dataSelection1: DataSelection;
  eventTypes: EventType[];
  dateRangePreset: string;
  styles: any; // Styles from GraphScreen
}

const LineGraph: React.FC<LineGraphProps> = ({
  graphData,
  dataSelection1,
  eventTypes,
  dateRangePreset,
  styles: graphStyles,
}) => {
  // Get unit label for y-axis title
  let unitLabelForTitle: string | undefined;
  if (dataSelection1.valueConfigId) {
    const eventType = eventTypes.find(t => t.id === dataSelection1.eventTypeId);
    const valueConfig = eventType?.valueConfigs?.find(c => c.id === dataSelection1.valueConfigId);
    if (valueConfig?.valueType === 'units' && valueConfig.unitType && valueConfig.specificUnit) {
      const units = SPECIFIC_UNITS[valueConfig.unitType];
      const unit = units?.find(u => u.value === valueConfig.specificUnit);
      if (unit) {
        unitLabelForTitle = unit.label;
      }
    }
  }
  
  const yAxisTitle = dataSelection1.label 
    ? (unitLabelForTitle ? `${dataSelection1.label} (${unitLabelForTitle})` : dataSelection1.label)
    : 'Value';
  
  const unitValues = graphData
    .map(d => d.unitValue)
    .filter((v): v is number => v !== undefined && v !== null && v > 0);
  
  if (unitValues.length === 0) {
    return (
      <View style={graphStyles.emptyChart}>
        <Text variant="body" color="textSecondary">No data for selected metric</Text>
      </View>
    );
  }
  
  const maxUnitValue = Math.max(...unitValues, 1);
  const xAxisHeight = 40; // Space for x-axis labels and title
  const topPadding = 8; // Padding at top to prevent cropping
  const chartHeight = 250;
  const totalHeight = chartHeight + xAxisHeight; // Total height including x-axis
  const availableHeight = chartHeight - xAxisHeight - topPadding; // Height available for the line graph (minus top padding)
  
  // Calculate dimensions accounting for y-axis
  const wrapperPadding = theme.spacing.xs; // graphCardWrapper paddingHorizontal
  const cardMargin = theme.spacing.md; // chartCard margin
  const cardPadding = theme.spacing.md; // Card padding="md"
  const yAxisWidth = 40;
  const yAxisTitleWidth = 30; // Width for y-axis title
  const chartWidth = screenWidth - (wrapperPadding * 2) - (cardMargin * 2) - (cardPadding * 2) - yAxisTitleWidth - yAxisWidth;
  const overlayPadding = theme.spacing.xs;
  const overlayWidth = chartWidth - (overlayPadding * 2); // Account for left and right padding
  const itemWidth = Math.max(1, overlayWidth / graphData.length);
  
  // Generate y-axis tick values
  const numTicks = 5;
  const yTicks: number[] = [];
  for (let i = numTicks; i >= 0; i--) {
    yTicks.push((maxUnitValue / numTicks) * i);
  }
  
  const eventType = eventTypes.find(t => t.id === dataSelection1.eventTypeId);
  const lineColor = eventType?.color || theme.colors.primary;
  const is90DayView = dateRangePreset === '90days';
  
  // Calculate points - matching working version coordinate system
  // X coordinates relative to overlay (which has left padding)  
  // Y coordinates: 0 = top (max value), availableHeight = bottom (min value)
  // Use availableHeight for y calculation since overlay height is availableHeight
  const points = graphData
    .map((point, index) => {
      if (point.unitValue === undefined || point.unitValue === null) return null;
      const x = (index + 0.5) * itemWidth; // Relative to overlay, not chartWidth
      // Y calculated using availableHeight to match overlay height
      const y = availableHeight - ((point.unitValue / maxUnitValue) * availableHeight);
      return {x, y, value: point.unitValue};
    })
    .filter((p): p is {x: number; y: number; value: number} => p !== null);
  
  const isToday = (dateString: string) => {
    const today = new Date();
    const date = new Date(dateString);
    return date.toDateString() === today.toDateString();
  };
  
  return (
    <View style={[graphStyles.chartContainer, {height: totalHeight}]}>
      <View style={graphStyles.barChartWithAxes}>
        {/* Y-axis title */}
        <View style={graphStyles.yAxisTitleContainer}>
          <Text style={graphStyles.yAxisTitle} numberOfLines={2}>
            {yAxisTitle}
          </Text>
        </View>
        <View style={{flex: 1, flexDirection: 'column'}}>
          {/* Row container for y-axis and chart */}
          <View style={graphStyles.lineGraphContent}>
            {/* Y-axis labels */}
            <View style={[graphStyles.yAxisContainer, {height: chartHeight + xAxisHeight, zIndex: 0}]}>
              {yTicks.map((tick, index) => {
                const positionFromBottom = (tick / maxUnitValue) * availableHeight;
                return (
                  <Text 
                    key={index} 
                    style={[
                      graphStyles.yAxisLabel,
                      {
                        position: 'absolute',
                        bottom: xAxisHeight + topPadding + positionFromBottom,
                        transform: [{translateY: 5}], // Center the label on the grid line
                      }
                    ]}
                  >
                    {tick.toFixed(1)}
                  </Text>
                );
              })}
            </View>
            
            {/* Chart area container - includes space for x-axis */}
            <View style={{position: 'relative', width: chartWidth, height: chartHeight + xAxisHeight}}>
              {/* Chart area */}
              <View style={[graphStyles.lineGraphChartArea, {width: chartWidth, height: chartHeight, zIndex: 1}]}>
                {/* Y-axis grid lines - render FIRST so they're behind the overlay */}
                <View style={[graphStyles.yAxisGrid, {bottom: xAxisHeight, top: topPadding, zIndex: 1}]}>
                  {yTicks.map((tick, index) => {
                    const positionFromBottom = (tick / maxUnitValue) * availableHeight;
                    return (
                      <View 
                        key={index} 
                        style={[
                          graphStyles.gridLine,
                          {bottom: positionFromBottom}
                        ]} 
                      />
                    );
                  })}
                  {/* Add grid line at 0 (bottom of chart) */}
                  <View 
                    style={[
                      graphStyles.gridLine,
                      {bottom: 0}
                    ]} 
                  />
                </View>
                
                {/* Line graph overlay - render AFTER grid so it's on top */}
                <View 
                  style={[
                    graphStyles.lineGraphOverlay, 
                    {
                      top: topPadding,
                      left: overlayPadding, // Explicit left positioning
                      height: availableHeight, // Match the coordinate system used for points
                      width: overlayWidth,
                      zIndex: 100, // Ensure overlay renders above everything
                      elevation: 10, // Android elevation for proper layering
                    }
                  ]} 
                  pointerEvents="none"
                >
                  {points.map((point, index) => {
                    if (index === 0) return null;
                    const prevPoint = points[index - 1];
                    const dx = point.x - prevPoint.x;
                    const dy = point.y - prevPoint.y;
                    const length = Math.sqrt(dx * dx + dy * dy);
                    const angle = Math.atan2(dy, dx) * (180 / Math.PI);
                    
                    return (
                      <View
                        key={`line-${index}`}
                        style={[
                          graphStyles.lineGraphLine,
                          {
                            left: prevPoint.x,
                            top: prevPoint.y,
                            width: length,
                            transform: [{rotate: `${angle}deg`}],
                            backgroundColor: lineColor,
                          },
                        ]}
                      />
                    );
                  }).filter(Boolean)}
                  {!is90DayView && points.map((point, index) => {
                    const pointSize = 8;
                    const pointRadius = pointSize / 2;
                    
                    return (
                      <View
                        key={`point-${index}`}
                        style={[
                          graphStyles.lineGraphPoint,
                          {
                            left: point.x - pointRadius,
                            top: point.y - pointRadius,
                            width: pointSize,
                            height: pointSize,
                            borderRadius: pointRadius,
                            backgroundColor: lineColor,
                            borderWidth: 0,
                          },
                        ]}
                      />
                    );
                  })}
                </View>
              </View>
              {/* X-axis labels - positioned at bottom of chart area */}
              <View style={[graphStyles.lineGraphXAxisContainer, {height: xAxisHeight, width: chartWidth, position: 'absolute', bottom: 0}]}>
                {/* Horizontal line above x-axis labels */}
                <View style={[graphStyles.gridLine, {top: 0, left: 0, right: 0}]} />
                <View style={graphStyles.lineGraphXAxisLabels}>
                  {graphData.map((point, index) => {
                    if (point.dayLabel !== '') {
                      const position = (index / (graphData.length - 1)) * 100;
                      return (
                        <Text 
                          key={index} 
                          variant="caption" 
                          style={[
                            graphStyles.xAxisLabel,
                            { left: `${position}%` },
                            isToday(point.date) && graphStyles.todayLabel
                          ]}>
                          {point.dayLabel}
                        </Text>
                      );
                    }
                    return null;
                  })}
                </View>
              </View>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
};

export default LineGraph;

