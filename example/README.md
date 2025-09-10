# Document Scanner Example

This is a complete Expo React Native application that demonstrates how to use the React Native Document Scanner package. The app showcases real-time document detection, automatic and manual capture modes, and document processing features.

## Features

- 📸 **Real-time Document Detection** - Live camera preview with document boundary detection
- 🤖 **Auto-capture Mode** - Automatically captures when document is consistently detected
- 👆 **Manual Capture Mode** - Manual control with live overlay showing detected corners
- 🔦 **Flash Control** - Toggle camera flash/torch
- ✨ **Image Enhancement** - Apply brightness, contrast adjustments
- 💾 **Save to Gallery** - Save scanned documents to device photo library
- 📤 **Share Documents** - Share scanned images via system share sheet
- 📄 **Multi-page Support** - Scan and manage multiple documents
- 🎯 **Quality Assessment** - Visual quality scoring of scanned documents

## Prerequisites

- Node.js 16+
- Expo CLI (`npm install -g @expo/cli`)
- iOS Simulator (for iOS) or Android emulator/device (for Android)
- Camera permissions on target device

## Installation

1. Navigate to the example directory:

   ```bash
   cd example
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Start the Expo development server:

   ```bash
   npx expo start
   ```

4. Open the app on your device:
   - **iOS**: Press `i` to open in iOS Simulator or scan QR code with Expo Go app
   - **Android**: Press `a` to open in Android emulator or scan QR code with Expo Go app

## Project Structure

```
example/
├── App.tsx                 # Main app with navigation setup
├── app.json               # Expo configuration
├── package.json           # Dependencies and scripts
├── tsconfig.json          # TypeScript configuration
└── src/
    ├── components/
    │   └── DocumentOverlay.tsx      # Document detection overlay
    ├── screens/
    │   ├── HomeScreen.tsx           # Welcome screen with features
    │   ├── DocumentScannerScreen.tsx # Camera screen with scanning
    │   └── ResultScreen.tsx         # Results display and actions
    └── utils/
        └── imageProcessing.ts       # Image conversion utilities
```

## Key Components

### DocumentScannerScreen

The main camera screen that demonstrates:

- Camera permission handling
- Real-time document detection
- Auto/manual capture modes
- Flash control
- Integration with the DocumentScanner class

```typescript
import { DocumentScanner } from "../../../src/react-native";

const scanner = new DocumentScanner(frameProvider, {
  maxNumDocuments: 1,
  enableAutoCapture: true,
  responseType: "base64",
  croppedImageQuality: 0.8,
});

const result = await scanner.scanDocument();
```

### DocumentOverlay

Visual overlay showing:

- Detected document boundaries
- Corner indicators for manual adjustment
- Real-time feedback during scanning

### ResultScreen

Document viewing and processing:

- Image display with quality metrics
- Enhancement controls
- Save to gallery functionality
- Share via system share sheet

## Usage Patterns

### Basic Auto-scan

```typescript
const frameProvider = createExpoFrameProvider(cameraRef);
const result = await scanDocument(frameProvider, {
  maxNumDocuments: 1,
  enableAutoCapture: true,
});
```

### Manual Capture with Live Preview

```typescript
const scanner = new DocumentScanner(frameProvider, {
  enableAutoCapture: false,
  letUserAdjustCrop: true,
});

// Start detection loop
const corners = await scanner.getDetectionRectangle();

// Manual capture when user taps
const document = await scanner.captureDocument(adjustedCorners);
```

### Multi-page Scanning

```typescript
const scanner = new DocumentScanner(frameProvider, {
  maxNumDocuments: 5,
  enableAutoCapture: true,
  detectionCountBeforeCapture: 15,
});

const result = await scanner.scanDocument();
// result.scannedImages contains up to 5 documents
```

## Configuration

### Camera Permissions

The app requests camera permissions automatically. Ensure your `app.json` includes:

```json
{
  "expo": {
    "plugins": [
      [
        "expo-camera",
        {
          "cameraPermission": "Allow app to access camera to scan documents."
        }
      ]
    ]
  }
}
```

### Performance Tuning

Adjust detection parameters for your use case:

```typescript
const scanner = new DocumentScanner(frameProvider, {
  // Faster detection, lower accuracy
  detectionCountBeforeCapture: 5,

  // Higher quality, slower processing
  croppedImageQuality: 0.95,

  // Keep color documents
  noGrayScale: true,
});
```

## Troubleshooting

### Camera Not Working

- Ensure camera permissions are granted
- Test on physical device (camera doesn't work in simulators)
- Check that camera is not being used by another app

### Poor Detection

- Ensure good lighting conditions
- Hold device steady
- Make sure document contrasts well with background
- Adjust `edgeThresholdFactor` in scanner options

### Performance Issues

- Lower the detection frame rate (increase setTimeout in detection loop)
- Reduce `maxDownscaleDim` in scanner options
- Use lower camera resolution

### Memory Issues

- Process documents one at a time
- Implement proper cleanup in frame providers
- Reduce `croppedImageQuality` for smaller files

## Extending the Example

### Custom Image Processing

Replace the mock `convertImageToFrame` function with actual image processing:

```typescript
import { manipulateAsync } from "expo-image-manipulator";

export async function convertImageToFrame(
  imageUri: string
): Promise<GenericFrame> {
  // Use expo-image-manipulator or react-native-image-processing
  // to convert image to RGBA buffer
}
```

### Advanced Overlays

Enhance the DocumentOverlay component:

- Draggable corner handles
- Perspective grid preview
- Confidence indicators
- Animation feedback

### Custom Enhancement Filters

Add more image processing options:

- Auto-contrast
- Noise reduction
- Text sharpening
- Background removal

## API Integration

The example demonstrates integration with the main package:

```typescript
import {
  DocumentScanner,
  scanDocument,
  type DocumentScannerOptions,
  type DocumentScannerResult,
  type ScannedDocument,
} from "../../../src/react-native";
```

All types are properly imported from the main package's type system.

## Building for Production

1. Configure app signing and build settings in `app.json`
2. Build for iOS: `npx expo build:ios`
3. Build for Android: `npx expo build:android`
4. Submit to app stores using `npx expo submit`

## Contributing

Contributions to improve the example are welcome:

1. Fork the repository
2. Create your feature branch
3. Test thoroughly on both iOS and Android
4. Submit a pull request

## License

This example follows the same license as the parent package.
