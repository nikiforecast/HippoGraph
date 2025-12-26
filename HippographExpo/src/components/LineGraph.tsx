import React, {useState} from 'react';
import {View, Dimensions, LayoutChangeEvent} from 'react-native';
import {LineChart} from 'react-native-chart-kit';
import {Text, theme} from '../design-system';
import {EventType, DataSelection} from '../types';
import {SPECIFIC_UNITS, getShortUnitLabel} from '../constants/unitConstants';
import {TIME_OF_DAY_CONFIG_ID} from '../constants/specialValueConfigs';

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
  // react-native-chart-kit handles Y-axis labels automatically
  const isTimeOfDay = dataSelection1.valueConfigId === TIME_OF_DAY_CONFIG_ID;
  
  // Get unit label for y-axis title
  let unitLabelForTitle: string | undefined;
  if (isTimeOfDay) {
    // Special handling for time of day - show "hours"
    unitLabelForTitle = 'hours';
  } else if (dataSelection1.valueConfigId) {
    const eventType = eventTypes.find(t => t.id === dataSelection1.eventTypeId);
    const valueConfig = eventType?.valueConfigs?.find(c => c.id === dataSelection1.valueConfigId);
    if (valueConfig?.valueType === 'units' && valueConfig.unitType && valueConfig.specificUnit) {
      unitLabelForTitle = getShortUnitLabel(valueConfig.unitType, valueConfig.specificUnit);
    }
  }
  
  const yAxisTitle = dataSelection1.label 
    ? (unitLabelForTitle ? `${dataSelection1.label} (${unitLabelForTitle})` : dataSelection1.label)
    : 'Value';
  
  // State to store container dimensions
  const [containerDimensions, setContainerDimensions] = useState<{width: number; height: number} | null>(null);
  
  const unitValues = graphData
    .map(d => d.unitValue)
    .filter((v): v is number => v !== undefined && v !== null);
  
  if (unitValues.length === 0) {
    return (
      <View style={graphStyles.emptyChart}>
        <Text variant="body" color="textSecondary">No data for selected metric</Text>
      </View>
    );
  }
  
  // For time of day, always use 0-24 hour range
  const maxUnitValue = isTimeOfDay ? 24 : Math.max(...unitValues.filter(v => v > 0), 1);
  
  // Handle layout to get actual container dimensions
  const handleLayout = (event: LayoutChangeEvent) => {
    const {width, height} = event.nativeEvent.layout;
    setContainerDimensions({width, height});
  };
  
  // Calculate chart dimensions from container or fallback to screen-based calculation
  // react-native-chart-kit needs explicit width/height and adds its own padding for labels (~40px for Y-axis, ~30px for X-axis)
  const containerWidth = containerDimensions?.width || (screenWidth - (theme.spacing.xs * 2) - (theme.spacing.md * 2) - (theme.spacing.md * 2));
  const containerHeight = containerDimensions?.height || 250;
  
  // Use container width but reduce slightly to ensure it fits within the card
  // The negative left margin gives us extra space, so we can use slightly less width
  const chartWidth = containerWidth;
  const chartHeight = Math.max(200, containerHeight); // Use full height - library handles its own padding
  
  // Get line color
  const eventType = eventTypes.find(t => t.id === dataSelection1.eventTypeId);
  const lineColorHex = eventType?.color || theme.colors.primary;
  
  // Helper to convert hex to rgba
  const hexToRgba = (hex: string, opacity: number = 1) => {
    const hexClean = hex.replace('#', '');
    const r = parseInt(hexClean.substring(0, 2), 16);
    const g = parseInt(hexClean.substring(2, 4), 16);
    const b = parseInt(hexClean.substring(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${opacity})`;
  };
  
  // Prepare data for react-native-chart-kit
  // Filter out points with no unitValue and map to chart format
  // react-native-chart-kit expects labels array and datasets array
  const validDataPoints = graphData.filter(d => d.unitValue !== undefined && d.unitValue !== null);
  const chartData = {
    labels: validDataPoints.map(d => d.dayLabel || ''),
    datasets: [{
      data: validDataPoints.map(d => d.unitValue!),
      color: (opacity = 1) => {
        // Increase opacity - ensure minimum of 0.9 for better visibility
        // This is the actual line color used by react-native-chart-kit
        const adjustedOpacity = Math.max(opacity, 0.9);
        return hexToRgba(lineColorHex, adjustedOpacity);
      },
      strokeWidth: 2,
    }],
  };
  
  // Chart configuration
  // Use surfaceElevated to match the Card component background
  const chartConfig = {
    backgroundColor: theme.colors.surfaceElevated,
    backgroundGradientFrom: theme.colors.surfaceElevated,
    backgroundGradientTo: theme.colors.surfaceElevated,
    decimalPlaces: isTimeOfDay ? 0 : 1,
    // Increase opacity for all views - ensure minimum opacity of 0.9 for better visibility
    color: (opacity = 1) => hexToRgba(lineColorHex, Math.max(opacity, 0.9)),
    labelColor: (opacity = 1) => hexToRgba(theme.colors.textSecondary, opacity),
    strokeWidth: 2,
    barPercentage: 0.5,
    useShadowColorFromDataset: false,
    propsForDots: {
      r: '4',
      strokeWidth: '0',
      stroke: lineColorHex,
    },
    propsForBackgroundLines: {
      strokeWidth: 1,
      stroke: theme.colors.border,
      strokeDasharray: '0',
    },
    propsForLabels: {
      fontSize: 10,
    },
  };
  
  // Ensure chart dimensions are valid and don't exceed screen bounds
  // Reduce left padding to give more space on the right
  const leftPaddingReduction = theme.spacing.sm; // Reduce left padding by 8px
  // Use the container width but account for the left margin reduction
  // The negative margin shifts the chart left, so we can use the full width without overrunning
  const chartWidthAdjusted = Math.max(Math.min(chartWidth, containerWidth), 200);
  const chartHeightAdjusted = Math.max(chartHeight, 200);
  
  return (
    <View 
      style={[graphStyles.chartContainer, {overflow: 'visible', minHeight: chartHeightAdjusted, position: 'relative'}]}
      onLayout={handleLayout}
    >
      {/* Chart wrapper with negative left margin to reduce left padding */}
      <View style={{marginLeft: -leftPaddingReduction}}>
        {/* Chart using react-native-chart-kit - handles both X and Y axis labels */}
        <LineChart
          data={chartData}
          width={chartWidthAdjusted}
          height={chartHeightAdjusted}
          chartConfig={chartConfig}
          bezier
          style={{
            marginVertical: 0,
            borderRadius: 0,
          }}
        withVerticalLabels={true}
        withHorizontalLabels={true}
        withInnerLines={true}
        withVerticalLines={false}
        withOuterLines={false}
        withDots={dateRangePreset !== '90days'}
        withShadow={false}
        segments={isTimeOfDay ? 12 : 5} // Number of horizontal grid lines
        fromZero={isTimeOfDay} // Start from 0 for time-of-day
        yAxisLabel=""
        yAxisSuffix=""
        yAxisInterval={isTimeOfDay ? 2 : 1} // For time-of-day, show every 2 hours
        formatYLabel={(value) => {
          const numValue = parseFloat(value);
          if (isTimeOfDay) {
            // Format as 24-hour time (HH:00)
            const hours = Math.floor(numValue);
            return `${hours.toString().padStart(2, '0')}:00`;
          }
          return numValue.toFixed(1);
        }}
        />
      </View>
      {/* Y-axis title - positioned as overlay on the left side of the chart */}
      <View 
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          bottom: 0,
          width: 30,
          alignItems: 'center',
          justifyContent: 'center',
          pointerEvents: 'none',
        }}
      >
        <Text 
          style={[
            graphStyles.yAxisTitle,
            {
              width: chartHeightAdjusted,
            }
          ]} 
          numberOfLines={2}
        >
          {yAxisTitle}
        </Text>
      </View>
    </View>
  );
};

export default LineGraph;
