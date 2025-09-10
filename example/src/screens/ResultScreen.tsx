import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Image,
  ScrollView,
  Alert,
  Dimensions,
} from 'react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RouteProp } from '@react-navigation/native';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import { RootStackParamList } from '../../App';
import { saveBase64Image, enhanceImage } from '../utils/imageProcessing';

type ResultScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Result'>;
type ResultScreenRouteProp = RouteProp<RootStackParamList, 'Result'>;

interface Props {
  navigation: ResultScreenNavigationProp;
  route: ResultScreenRouteProp;
}

const { width: screenWidth } = Dimensions.get('window');

const ResultScreen: React.FC<Props> = ({ navigation, route }) => {
  const { scannedImages } = route.params;
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);

  const currentImage = scannedImages[currentImageIndex];

  const saveToGallery = async () => {
    try {
      setIsProcessing(true);
      
      // Request media library permissions
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Please allow access to save images to your gallery');
        return;
      }

      // Save the base64 image
      const fileUri = await saveBase64Image(currentImage.croppedImage, `scanned_doc_${Date.now()}.jpg`);
      
      // Save to media library
      await MediaLibrary.saveToLibraryAsync(fileUri);
      
      Alert.alert('Success', 'Image saved to gallery successfully!');
    } catch (error) {
      console.error('Error saving image:', error);
      Alert.alert('Error', 'Failed to save image to gallery');
    } finally {
      setIsProcessing(false);
    }
  };

  const shareImage = async () => {
    try {
      setIsProcessing(true);
      
      // Save base64 to temporary file
      const fileUri = await saveBase64Image(currentImage.croppedImage, `temp_scanned_doc.jpg`);
      
      // Share the file
      await Sharing.shareAsync(fileUri, {
        mimeType: 'image/jpeg',
        dialogTitle: 'Share Scanned Document',
      });
    } catch (error) {
      console.error('Error sharing image:', error);
      Alert.alert('Error', 'Failed to share image');
    } finally {
      setIsProcessing(false);
    }
  };

  const enhanceCurrentImage = async () => {
    try {
      setIsProcessing(true);
      
      // First save the current base64 image to get a URI
      const tempUri = await saveBase64Image(currentImage.croppedImage, `temp_enhance.jpg`);
      
      // Enhance the image
      await enhanceImage(tempUri, {
        brightness: 10,
        contrast: 1.2,
        quality: 0.9,
      });
      
      // You would update the current image with enhanced version
      // This is a simplified example
      Alert.alert('Enhanced', 'Image has been enhanced!');
    } catch (error) {
      console.error('Error enhancing image:', error);
      Alert.alert('Error', 'Failed to enhance image');
    } finally {
      setIsProcessing(false);
    }
  };

  const scanAnother = () => {
    navigation.navigate('DocumentScanner');
  };

  const goHome = () => {
    navigation.navigate('Home');
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {/* Image Display */}
        <View style={styles.imageContainer}>
          <Image
            source={{ uri: currentImage.croppedImage }}
            style={styles.image}
            resizeMode="contain"
          />
          
          {/* Image Info */}
          <View style={styles.imageInfo}>
            <Text style={styles.infoText}>
              Page {currentImage.pageNumber} of {scannedImages.length}
            </Text>
            <Text style={styles.infoText}>
              Quality: {Math.round(currentImage.quality * 100)}%
            </Text>
            <Text style={styles.infoText}>
              Size: {currentImage.detectedRectangle ? 
                `${Math.round(currentImage.detectedRectangle[2]?.x - currentImage.detectedRectangle[0]?.x || 0)}x${Math.round(currentImage.detectedRectangle[2]?.y - currentImage.detectedRectangle[0]?.y || 0)}` : 
                'Unknown'}
            </Text>
          </View>
        </View>

        {/* Navigation for multiple images */}
        {scannedImages.length > 1 && (
          <View style={styles.navigationContainer}>
            <TouchableOpacity
              style={[styles.navButton, currentImageIndex === 0 && styles.navButtonDisabled]}
              onPress={() => setCurrentImageIndex(Math.max(0, currentImageIndex - 1))}
              disabled={currentImageIndex === 0}
            >
              <Text style={styles.navButtonText}>← Previous</Text>
            </TouchableOpacity>
            
            <Text style={styles.pageIndicator}>
              {currentImageIndex + 1} / {scannedImages.length}
            </Text>
            
            <TouchableOpacity
              style={[styles.navButton, currentImageIndex === scannedImages.length - 1 && styles.navButtonDisabled]}
              onPress={() => setCurrentImageIndex(Math.min(scannedImages.length - 1, currentImageIndex + 1))}
              disabled={currentImageIndex === scannedImages.length - 1}
            >
              <Text style={styles.navButtonText}>Next →</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Action Buttons */}
        <View style={styles.actionsContainer}>
          <TouchableOpacity
            style={[styles.actionButton, styles.enhanceButton]}
            onPress={enhanceCurrentImage}
            disabled={isProcessing}
          >
            <Text style={styles.actionButtonText}>✨ Enhance</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.saveButton]}
            onPress={saveToGallery}
            disabled={isProcessing}
          >
            <Text style={styles.actionButtonText}>💾 Save</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.shareButton]}
            onPress={shareImage}
            disabled={isProcessing}
          >
            <Text style={styles.actionButtonText}>📤 Share</Text>
          </TouchableOpacity>
        </View>

        {/* Bottom Actions */}
        <View style={styles.bottomActions}>
          <TouchableOpacity style={styles.secondaryButton} onPress={scanAnother}>
            <Text style={styles.secondaryButtonText}>Scan Another</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.primaryButton} onPress={goHome}>
            <Text style={styles.primaryButtonText}>Done</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollContainer: {
    flexGrow: 1,
    padding: 20,
  },
  imageContainer: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  image: {
    width: screenWidth - 80,
    height: (screenWidth - 80) * 1.3, // A4 ratio
    alignSelf: 'center',
    borderRadius: 8,
  },
  imageInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 15,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  infoText: {
    fontSize: 12,
    color: '#666',
  },
  navigationContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingHorizontal: 20,
  },
  navButton: {
    backgroundColor: '#2196F3',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 20,
  },
  navButtonDisabled: {
    backgroundColor: '#ccc',
  },
  navButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  pageIndicator: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  actionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 30,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 15,
    marginHorizontal: 5,
    borderRadius: 10,
    alignItems: 'center',
  },
  enhanceButton: {
    backgroundColor: '#FF9800',
  },
  saveButton: {
    backgroundColor: '#4CAF50',
  },
  shareButton: {
    backgroundColor: '#2196F3',
  },
  actionButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  bottomActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 15,
  },
  secondaryButton: {
    flex: 1,
    backgroundColor: 'white',
    paddingVertical: 15,
    borderRadius: 25,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2196F3',
  },
  secondaryButtonText: {
    color: '#2196F3',
    fontSize: 16,
    fontWeight: '600',
  },
  primaryButton: {
    flex: 1,
    backgroundColor: '#2196F3',
    paddingVertical: 15,
    borderRadius: 25,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default ResultScreen;
