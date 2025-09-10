import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Alert,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { StackNavigationProp } from '@react-navigation/stack';
import { RouteProp } from '@react-navigation/native';
import { RootStackParamList } from '../../App';
import { DocumentScanner } from '../../../src/react-native';
import type { DocumentScannerResult } from '../../../src/types';
import { createExpoFrameProvider } from '../utils/imageProcessing';
import DocumentOverlay from '../components/DocumentOverlay';

type DocumentScannerScreenNavigationProp = StackNavigationProp<RootStackParamList, 'DocumentScanner'>;
type DocumentScannerScreenRouteProp = RouteProp<RootStackParamList, 'DocumentScanner'>;

interface Props {
  navigation: DocumentScannerScreenNavigationProp;
  route: DocumentScannerScreenRouteProp;
}

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

const DocumentScannerScreen: React.FC<Props> = ({ navigation }) => {
  const [permission, requestPermission] = useCameraPermissions();
  const [isScanning, setIsScanning] = useState(false);
  const [scanner, setScanner] = useState<DocumentScanner | null>(null);
  const [detectedCorners, setDetectedCorners] = useState<any[] | null>(null);
  const [captureMode, setCaptureMode] = useState<'auto' | 'manual'>('auto');
  const [flashEnabled, setFlashEnabled] = useState(false);
  const cameraRef = useRef<CameraView>(null);

  useEffect(() => {
    if (!permission) {
      requestPermission();
    }
  }, [permission, requestPermission]);

  useEffect(() => {
    let detectionInterval: NodeJS.Timeout;

    if (scanner && captureMode === 'manual') {
      // Start real-time detection for manual mode
      detectionInterval = setInterval(async () => {
        try {
          const corners = await scanner.getDetectionRectangle();
          setDetectedCorners(corners);
        } catch (error) {
          console.error('Detection error:', error);
        }
      }, 200); // 5 FPS detection
    }

    return () => {
      if (detectionInterval) {
        clearInterval(detectionInterval);
      }
    };
  }, [scanner, captureMode]);

  const startScanning = async () => {
    if (!cameraRef.current) return;

    try {
      setIsScanning(true);
      
      const frameProvider = createExpoFrameProvider(async () => {
        const photo = await cameraRef.current?.takePictureAsync({
          quality: 1.0,
          base64: false,
        });
        if (!photo) {
          throw new Error('Failed to take picture');
        }
        return {
          uri: photo.uri,
          width: photo.width,
          height: photo.height,
        };
      });

      const documentScanner = new DocumentScanner(frameProvider, {
        maxNumDocuments: 1,
        enableAutoCapture: captureMode === 'auto',
        detectionCountBeforeCapture: 15,
        responseType: 'base64',
        croppedImageQuality: 0.8,
        noGrayScale: false,
      });

      setScanner(documentScanner);

      if (captureMode === 'auto') {
        // Auto mode: start scanning and wait for result
        const result = await documentScanner.scanDocument();
        handleScanResult(result);
      }
      // Manual mode: scanner is ready for manual capture
    } catch (error) {
      console.error('Error starting scanner:', error);
      Alert.alert('Error', 'Failed to start document scanner');
      setIsScanning(false);
    }
  };

  const manualCapture = async () => {
    if (!scanner) return;

    try {
      const document = await scanner.captureDocument(detectedCorners || undefined);
      if (document) {
        const result: DocumentScannerResult = {
          scannedImages: [document],
          status: 'success',
        };
        handleScanResult(result);
      }
    } catch (error) {
      console.error('Manual capture error:', error);
      Alert.alert('Error', 'Failed to capture document');
    }
  };

  const handleScanResult = (result: DocumentScannerResult) => {
    setIsScanning(false);
    scanner?.stopScanning();
    setScanner(null);
    
    if (result.status === 'success' && result.scannedImages.length > 0) {
      navigation.navigate('Result', { scannedImages: result.scannedImages });
    } else {
      Alert.alert('Scan Failed', result.message || 'No document was detected');
    }
  };

  const toggleCaptureMode = () => {
    setCaptureMode(captureMode === 'auto' ? 'manual' : 'auto');
    setDetectedCorners(null);
  };

  const toggleFlash = () => {
    setFlashEnabled(!flashEnabled);
  };

  if (!permission) {
    return (
      <View style={styles.permissionContainer}>
        <ActivityIndicator size="large" color="#2196F3" />
        <Text style={styles.permissionText}>Requesting camera permission...</Text>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.permissionContainer}>
        <Text style={styles.permissionText}>No access to camera</Text>
        <Text style={styles.permissionSubtext}>
          Please enable camera permission in your device settings
        </Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.cameraContainer}>
        <CameraView
          ref={cameraRef}
          style={styles.camera}
          facing="back"
          flash={flashEnabled ? 'on' : 'off'}
        >
          {/* Document overlay for manual mode */}
          {captureMode === 'manual' && detectedCorners && (
            <DocumentOverlay
              corners={detectedCorners}
              screenWidth={screenWidth}
              screenHeight={screenHeight - 200} // Account for UI elements
            />
          )}

          {/* Scanning indicator for auto mode */}
          {isScanning && captureMode === 'auto' && (
            <View style={styles.scanningOverlay}>
              <ActivityIndicator size="large" color="white" />
              <Text style={styles.scanningText}>Detecting document...</Text>
              <Text style={styles.scanningSubtext}>Hold steady</Text>
            </View>
          )}
        </CameraView>

        {/* Controls */}
        <View style={styles.controls}>
          <View style={styles.topControls}>
            <TouchableOpacity style={styles.controlButton} onPress={toggleFlash}>
              <Text style={styles.controlButtonText}>
                {flashEnabled ? '🔦' : '💡'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.controlButton} onPress={toggleCaptureMode}>
              <Text style={styles.controlButtonText}>
                {captureMode === 'auto' ? '🤖' : '👆'}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.bottomControls}>
            <Text style={styles.modeText}>
              Mode: {captureMode === 'auto' ? 'Auto Capture' : 'Manual Capture'}
            </Text>
            
            {!isScanning ? (
              <TouchableOpacity style={styles.scanButton} onPress={startScanning}>
                <Text style={styles.scanButtonText}>
                  {captureMode === 'auto' ? 'Start Scanning' : 'Start Detection'}
                </Text>
              </TouchableOpacity>
            ) : captureMode === 'manual' ? (
              <TouchableOpacity style={styles.captureButton} onPress={manualCapture}>
                <Text style={styles.captureButtonText}>📷</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  permissionText: {
    fontSize: 18,
    textAlign: 'center',
    marginTop: 20,
  },
  permissionSubtext: {
    fontSize: 14,
    textAlign: 'center',
    marginTop: 10,
    color: '#666',
  },
  cameraContainer: {
    flex: 1,
  },
  camera: {
    flex: 1,
  },
  scanningOverlay: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: [{ translateX: -100 }, { translateY: -50 }],
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.7)',
    padding: 20,
    borderRadius: 10,
  },
  scanningText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginTop: 10,
  },
  scanningSubtext: {
    color: 'white',
    fontSize: 14,
    marginTop: 5,
  },
  controls: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.8)',
    padding: 20,
  },
  topControls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  controlButton: {
    width: 50,
    height: 50,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
  },
  controlButtonText: {
    fontSize: 20,
  },
  bottomControls: {
    alignItems: 'center',
  },
  modeText: {
    color: 'white',
    fontSize: 16,
    marginBottom: 15,
  },
  scanButton: {
    backgroundColor: '#2196F3',
    paddingVertical: 15,
    paddingHorizontal: 30,
    borderRadius: 25,
  },
  scanButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  captureButton: {
    backgroundColor: 'white',
    width: 70,
    height: 70,
    borderRadius: 35,
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureButtonText: {
    fontSize: 30,
  },
});

export default DocumentScannerScreen;
