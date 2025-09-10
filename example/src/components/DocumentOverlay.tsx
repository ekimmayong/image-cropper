import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';

interface DocumentOverlayProps {
  corners: Array<{ x: number; y: number }>;
  screenWidth: number;
  screenHeight: number;
  overlayColor?: string;
  overlayWidth?: number;
}

const DocumentOverlay: React.FC<DocumentOverlayProps> = ({
  corners,
  screenWidth,
  screenHeight,
  overlayColor = '#00FF00',
  overlayWidth = 3,
}) => {
  if (!corners || corners.length !== 4) {
    return null;
  }

  // Convert corners to screen coordinates
  const screenCorners = corners.map((corner) => ({
    x: (corner.x / 100) * screenWidth, // Assuming corners are in percentage
    y: (corner.y / 100) * screenHeight,
  }));

  // Create points string for polygon
  const points = screenCorners
    .map((corner) => `${corner.x},${corner.y}`)
    .join(' ');

  return (
    <View style={[styles.overlay, { width: screenWidth, height: screenHeight }]}>
      <Svg
        width={screenWidth}
        height={screenHeight}
        style={StyleSheet.absoluteFillObject}
      >
        <Polygon
          points={points}
          fill="none"
          stroke={overlayColor}
          strokeWidth={overlayWidth}
          strokeDasharray="10,5"
        />
        
        {/* Corner indicators */}
        {screenCorners.map((corner, index) => (
          <circle
            key={index}
            cx={corner.x}
            cy={corner.y}
            r="8"
            fill={overlayColor}
            opacity="0.8"
          />
        ))}
      </Svg>
      
      {/* Corner drag handles (for manual adjustment - can be enhanced) */}
      {screenCorners.map((corner, index) => (
        <View
          key={index}
          style={[
            styles.cornerHandle,
            {
              left: corner.x - 15,
              top: corner.y - 15,
              borderColor: overlayColor,
            },
          ]}
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  cornerHandle: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderWidth: 3,
    borderRadius: 15,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
});

export default DocumentOverlay;
