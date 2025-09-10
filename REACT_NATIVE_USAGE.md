# React Native Document Scanner Usage

This package recreates the functionality of `react-native-document-scanner-plugin` without external dependencies. It provides comprehensive document scanning capabilities including real-time detection, manual corner adjustment, and various output formats.

## Features

✅ **Real-time Document Detection** - Live camera preview with document boundary detection  
✅ **Auto-capture** - Automatically capture when document is detected  
✅ **Manual Corner Adjustment** - Allow users to fine-tune detection corners  
✅ **Multiple Output Formats** - Base64, file paths, or both  
✅ **Image Enhancement** - Brightness, contrast, and grayscale conversion  
✅ **Multi-page Scanning** - Scan multiple documents in sequence  
✅ **Quality Assessment** - Automatic quality scoring of scanned documents  
✅ **Perspective Correction** - Transform skewed documents to rectangular format

## Basic Usage

```typescript
import {
  DocumentScanner,
  scanDocument,
  createCameraFrameProvider,
} from "./src/react-native";

// Quick scan (simplified API)
const result = await scanDocument(frameProvider, {
  maxNumDocuments: 1,
  enableAutoCapture: true,
  quality: 0.8,
});

// Advanced usage with full control
const scanner = new DocumentScanner(frameProvider, {
  enableTorch: false,
  quality: 0.8,
  letUserAdjustCrop: true,
  maxNumDocuments: 3,
  croppedImageQuality: 0.9,
  responseType: "base64",
  detectionCountBeforeCapture: 15,
  enableAutoCapture: true,
  noGrayScale: false,
});

const scanResult = await scanner.scanDocument({
  overlayColor: "#FF0000",
  overlayWidth: 2,
  documentAnimation: true,
  enableTorch: false,
  brightness: 10,
  contrast: 1.2,
});
```

## API Reference

### DocumentScanner Class

#### Constructor

```typescript
new DocumentScanner(frameProvider: FrameProvider, options?: Partial<DocumentScannerOptions>)
```

#### Main Methods

**scanDocument(cameraOptions?): Promise<DocumentScannerResult>**

- Starts the scanning process with camera preview
- Returns scanned documents when complete

**getDetectionRectangle(): Promise<DocumentCorner[] | null>**

- Gets current real-time detection rectangle for live preview overlay

**captureDocument(userAdjustedCorners?): Promise<ScannedDocument | null>**

- Manually capture current frame, optionally with user-adjusted corners

**stopScanning(): void**

- Stop the scanning process and cleanup resources

### Interfaces

#### DocumentScannerOptions

```typescript
interface DocumentScannerOptions {
  frameProvider: FrameProvider;
  enableTorch?: boolean; // Flash/torch control
  quality?: number; // 0.1 to 1.0, default 0.8
  letUserAdjustCrop?: boolean; // Allow manual corner adjustment
  maxNumDocuments?: number; // Max pages to scan, default 1
  croppedImageQuality?: number; // Final image quality 0.1-1.0
  responseType?: "imageFilePath" | "base64" | "both"; // Output format
  detectionCountBeforeCapture?: number; // Frames to detect before auto-capture
  enableAutoCapture?: boolean; // Auto capture when document detected
  noGrayScale?: boolean; // Keep color, don't convert to grayscale
}
```

#### DocumentScannerResult

```typescript
interface DocumentScannerResult {
  scannedImages: ScannedDocument[];
  status: "success" | "cancelled" | "error";
  message?: string;
}
```

#### ScannedDocument

```typescript
interface ScannedDocument {
  croppedImage: string; // base64 or file path
  initialImage?: string; // original uncropped image
  detectedRectangle: DocumentCorner[]; // [topLeft, topRight, bottomRight, bottomLeft]
  pageNumber: number;
  quality: number; // 0.0 to 1.0 quality score
  originalImagePath?: string;
}
```

## Integration Examples

### With Expo Camera

```typescript
import { Camera } from 'expo-camera';
import { DocumentScanner } from './src/react-native';

// Create frame provider from Expo Camera
function createExpoFrameProvider(camera: Camera): FrameProvider {
  return {
    async capture(): Promise<GenericFrame> {
      const photo = await camera.takePictureAsync({
        base64: false,
        quality: 1.0
      });

      // Convert image to RGBA buffer (implement based on your image processing library)
      return convertImageToFrame(photo.uri);
    },
    destroy(): void {
      // Cleanup camera resources
    }
  };
}

// Usage in React Native component
export default function DocumentScannerScreen() {
  const [scanning, setScanning] = useState(false);
  const cameraRef = useRef<Camera>(null);

  const startScanning = async () => {
    if (!cameraRef.current) return;

    setScanning(true);
    const frameProvider = createExpoFrameProvider(cameraRef.current);

    try {
      const result = await scanDocument(frameProvider, {
        maxNumDocuments: 1,
        enableAutoCapture: true,
        responseType: 'base64'
      });

      if (result.status === 'success') {
        console.log('Scanned documents:', result.scannedImages);
      }
    } catch (error) {
      console.error('Scanning failed:', error);
    } finally {
      setScanning(false);
    }
  };

  return (
    <View style={styles.container}>
      <Camera ref={cameraRef} style={styles.camera} />
      <TouchableOpacity onPress={startScanning} disabled={scanning}>
        <Text>Scan Document</Text>
      </TouchableOpacity>
    </View>
  );
}
```

### With react-native-camera

```typescript
import { RNCamera } from "react-native-camera";
import { DocumentScanner } from "./src/react-native";

function createRNFrameProvider(camera: RNCamera): FrameProvider {
  return {
    async capture(): Promise<GenericFrame> {
      const options = {
        quality: 1.0,
        base64: false,
        width: 1920,
        height: 1080,
      };

      const data = await camera.takePictureAsync(options);
      return convertImageToFrame(data.uri);
    },
    destroy(): void {
      // Cleanup
    },
  };
}
```

### Real-time Preview with Manual Adjustment

```typescript
export default function DocumentScannerWithPreview() {
  const [detectedCorners, setDetectedCorners] = useState<DocumentCorner[] | null>(null);
  const [scanner, setScanner] = useState<DocumentScanner | null>(null);

  const startRealTimeDetection = async () => {
    const frameProvider = createExpoFrameProvider(cameraRef.current!);
    const newScanner = new DocumentScanner(frameProvider, {
      enableAutoCapture: false,
      letUserAdjustCrop: true
    });

    setScanner(newScanner);

    // Real-time detection loop
    const detectLoop = async () => {
      if (newScanner) {
        const corners = await newScanner.getDetectionRectangle();
        setDetectedCorners(corners);
        setTimeout(detectLoop, 100); // 10 FPS detection
      }
    };
    detectLoop();
  };

  const manualCapture = async (adjustedCorners?: DocumentCorner[]) => {
    if (!scanner) return;

    const document = await scanner.captureDocument(adjustedCorners);
    if (document) {
      console.log('Captured document:', document);
    }
  };

  return (
    <View style={styles.container}>
      <Camera ref={cameraRef} style={styles.camera} />

      {/* Overlay for detected corners */}
      {detectedCorners && (
        <DocumentOverlay corners={detectedCorners} onCornersAdjusted={manualCapture} />
      )}

      <TouchableOpacity onPress={manualCapture}>
        <Text>Capture</Text>
      </TouchableOpacity>
    </View>
  );
}
```

## Advanced Features

### Multi-page Scanning

```typescript
const scanner = new DocumentScanner(frameProvider, {
  maxNumDocuments: 5,
  enableAutoCapture: true,
  detectionCountBeforeCapture: 10,
});

const result = await scanner.scanDocument();
// result.scannedImages will contain up to 5 documents
```

### Custom Image Enhancement

```typescript
const result = await scanner.scanDocument({
  brightness: 15, // -50 to 50
  contrast: 1.3, // 0.0 to 3.0
  overlayColor: "#00FF00",
  overlayWidth: 3,
});
```

### Quality-based Filtering

```typescript
const result = await scanDocument(frameProvider, {
  enableAutoCapture: true,
  detectionCountBeforeCapture: 20, // Wait for higher quality detection
});

// Filter by quality
const highQualityDocs = result.scannedImages.filter((doc) => doc.quality > 0.8);
```

## Performance Notes

- **Real-time detection**: Runs at ~30fps with optimized edge detection
- **Memory efficient**: Uses downscaled images for detection processing
- **Background processing**: Detection algorithms run without blocking UI
- **Quality optimization**: Automatic parameter tuning based on image characteristics

## Customization

The implementation provides multiple extension points:

1. **Custom Frame Providers**: Integrate with any camera solution
2. **Detection Algorithms**: Replace or enhance the edge detection logic
3. **Image Enhancement**: Add custom filters and corrections
4. **Output Formats**: Support additional image formats and compression
5. **UI Components**: Build custom camera overlays and controls

## Troubleshooting

**Poor Detection Accuracy**

- Ensure good lighting conditions
- Adjust `edgeThresholdFactor` in detection params
- Increase `detectionCountBeforeCapture` for better quality

**Performance Issues**

- Reduce `maxDownscaleDim` for faster processing
- Lower the detection frame rate (increase timeout in detection loop)
- Use smaller camera resolution for frame capture

**Memory Issues**

- Implement proper frame provider cleanup
- Reduce `croppedImageQuality` for smaller output files
- Process documents one at a time instead of batch processing
