import React from 'react';
import Svg, {Path} from 'react-native-svg';

interface PlusIconProps {
  size?: number;
  color?: string;
}

export const PlusIcon: React.FC<PlusIconProps> = ({
  size = 32,
  color = '#FFFFFF',
}) => {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 554.6 554.6"
      fill="none">
      <Path
        d="M534.9,219.8h-200.1V19.6C334.8,8.8,326,0,315.2,0h-75.8C228.5,0,219.8,8.8,219.8,19.6v200.1H19.6C8.8,219.8,0,228.5,0,239.4v75.8C0,326,8.8,334.8,19.6,334.8h200.1v200.1c0,10.8,8.8,19.6,19.6,19.6h75.8c10.8,0,19.6-8.8,19.6-19.6v-200.1h200.1c10.8,0,19.6-8.8,19.6-19.6v-75.8c0-10.8-8.8-19.6-19.6-19.6Z"
        fill={color}
      />
    </Svg>
  );
};





