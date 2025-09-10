import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import * as FileSystem from 'expo-file-system';
import type { GenericFrame, FrameProvider } from '../../../src/types';

/**
 * Converts an image URI to a GenericFrame (RGBA buffer)
 * This is a simplified implementation - in a real app you'd want more robust image processing
 */
export async function convertImageToFrame(imageUri: string): Promise<GenericFrame> {
  try {
    // First, get the image info
    const imageInfo = await FileSystem.getInfoAsync(imageUri);
    if (!imageInfo.exists) {
      throw new Error('Image file does not exist');
    }

    // For this example, we'll create a mock frame
    // In a real implementation, you would:
    // 1. Load the image using expo-image-manipulator or similar
    // 2. Convert to RGBA buffer
    // 3. Return the GenericFrame

    // Mock frame data (this should be replaced with actual image processing)
    const mockWidth = 800;
    const mockHeight = 600;
    const mockData = new Uint8ClampedArray(mockWidth * mockHeight * 4);

    // Fill with white background for demonstration
    for (let i = 0; i < mockData.length; i += 4) {
      mockData[i] = 255;     // R
      mockData[i + 1] = 255; // G
      mockData[i + 2] = 255; // B
      mockData[i + 3] = 255; // A
    }

    return {
      width: mockWidth,
      height: mockHeight,
      data: mockData
    };
  } catch (error) {
    console.error('Error converting image to frame:', error);
    throw error;
  }
}

/**
 * Creates a FrameProvider from Expo Camera
 */
export function createExpoFrameProvider(
  takePictureAsync: () => Promise<{ uri: string; width: number; height: number }>
): FrameProvider {
  return {
    async capture(): Promise<GenericFrame> {
      try {
        const photo = await takePictureAsync();
        return await convertImageToFrame(photo.uri);
      } catch (error) {
        console.error('Error capturing frame:', error);
        throw error;
      }
    },
    destroy(): void {
      // Cleanup camera resources if needed
    }
  };
}

/**
 * Save base64 image to device storage
 */
export async function saveBase64Image(base64Data: string, filename?: string): Promise<string> {
  try {
    const fileName = filename || `scanned_document_${Date.now()}.jpg`;
    const fileUri = FileSystem.documentDirectory + fileName;

    // Remove data URL prefix if present
    const base64Image = base64Data.replace(/^data:image\/[a-z]+;base64,/, '');

    await FileSystem.writeAsStringAsync(fileUri, base64Image, {
      encoding: FileSystem.EncodingType.Base64,
    });

    return fileUri;
  } catch (error) {
    console.error('Error saving base64 image:', error);
    throw error;
  }
}

/**
 * Enhance image quality using expo-image-manipulator
 */
export async function enhanceImage(
  imageUri: string,
  options: {
    brightness?: number;
    contrast?: number;
    quality?: number;
  } = {}
): Promise<string> {
  try {
    const { quality = 0.8 } = options;

    const result = await manipulateAsync(
      imageUri,
      [
        // Apply brightness and contrast adjustments
        // Note: expo-image-manipulator has limited filters
        // You might want to use a more advanced image processing library
      ],
      {
        compress: quality,
        format: SaveFormat.JPEG,
      }
    );

    return result.uri;
  } catch (error) {
    console.error('Error enhancing image:', error);
    throw error;
  }
}

/**
 * Get dimensions of an image
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function getImageDimensions(_imageUri: string): Promise<{ width: number; height: number }> {
  try {
    // This is a mock implementation
    // In a real app, you would use expo-image-manipulator or similar to get actual dimensions
    return { width: 800, height: 600 };
  } catch (error) {
    console.error('Error getting image dimensions:', error);
    return { width: 800, height: 600 };
  }
}
