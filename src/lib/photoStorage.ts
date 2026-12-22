import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

/** Longest edge after on-device compression (~200–400 KB JPEGs). */
const MAX_EDGE_PX = 1440;
const JPEG_QUALITY = 0.8;
const PHOTOS_DIR_NAME = 'photo-moments';

export type PhotoSource = 'library' | 'camera';

export interface PickedPhoto {
  uri: string;
  width: number;
  height: number;
}

export interface StoredPhoto {
  localUri: string;
  width: number;
  height: number;
}

/** Opens the photo library or camera. Returns null when the user cancels. */
export async function pickPhoto(source: PhotoSource): Promise<PickedPhoto | null> {
  if (source === 'camera') {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      throw new Error('Camera permission is required to capture a Photo Moment.');
    }
  } else {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      throw new Error('Photo library permission is required to add a Photo Moment.');
    }
  }

  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: ['images'],
    allowsEditing: false,
    quality: 1,
    exif: false,
  };

  const result =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);

  if (result.canceled || result.assets.length === 0) return null;
  const asset = result.assets[0];
  return { uri: asset.uri, width: asset.width, height: asset.height };
}

function photosDirectory(monthKey: string): Directory {
  const dir = new Directory(Paths.document, PHOTOS_DIR_NAME, monthKey);
  if (!dir.exists) {
    dir.create({ intermediates: true, idempotent: true });
  }
  return dir;
}

/**
 * Compresses a picked photo and stores it in the app's private sandbox:
 *   <documents>/photo-moments/<YYYY-MM>/<id>.jpg
 */
export async function compressAndStorePhoto(
  picked: PickedPhoto,
  photoId: string,
  monthKey: string
): Promise<StoredPhoto> {
  const longest = Math.max(picked.width, picked.height);
  const context = ImageManipulator.manipulate(picked.uri);
  if (longest > MAX_EDGE_PX) {
    if (picked.width >= picked.height) {
      context.resize({ width: MAX_EDGE_PX });
    } else {
      context.resize({ height: MAX_EDGE_PX });
    }
  }
  const imageRef = await context.renderAsync();
  const saved = await imageRef.saveAsync({
    compress: JPEG_QUALITY,
    format: SaveFormat.JPEG,
  });

  const destination = new File(photosDirectory(monthKey), `${photoId}.jpg`);
  if (destination.exists) destination.delete();
  await new File(saved.uri).copy(destination);

  return {
    localUri: destination.uri,
    width: saved.width,
    height: saved.height,
  };
}

/** Returns the JPEG bytes as base64 for uploading to Google Drive. */
export async function readPhotoBase64(localUri: string): Promise<string> {
  return new File(localUri).base64();
}

export function localPhotoExists(localUri?: string): boolean {
  if (!localUri) return false;
  try {
    return new File(localUri).exists;
  } catch {
    return false;
  }
}

export function deleteLocalPhoto(localUri?: string): void {
  if (!localUri) return;
  try {
    const file = new File(localUri);
    if (file.exists) file.delete();
  } catch {
    // Already gone — nothing to clean up
  }
}

/**
 * Writes bytes downloaded from Google Drive back into the private sandbox
 * (used to restore Photo Moments on a new device or after reinstall).
 */
export async function writeRestoredPhoto(
  photoId: string,
  monthKey: string,
  bytes: ArrayBuffer
): Promise<string> {
  const destination = new File(photosDirectory(monthKey), `${photoId}.jpg`);
  if (!destination.exists) destination.create({ intermediates: true });
  await destination.write(new Uint8Array(bytes));
  return destination.uri;
}
