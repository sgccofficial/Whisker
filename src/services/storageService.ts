import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { auth, storage } from '../firebase';

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export interface UploadedMediaResult {
  url: string;
  storagePath: string;
}

function sanitizeFileSegment(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80) || 'image.jpg';
}

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header?.match(/data:([^;]+);/);
  const contentType = mimeMatch?.[1] || 'image/jpeg';
  const binary = atob(base64 || '');
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: contentType });
}

export async function compressImageToBlob(file: File, maxDim = 1280): Promise<Blob> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Only image files can be uploaded.');
  }
  if (file.size <= 350 * 1024 && file.type !== 'image/heic') {
    return file;
  }

  return new Promise<Blob>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => resolve(file);
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(file);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              resolve(file);
              return;
            }
            resolve(blob);
          },
          'image/jpeg',
          0.84
        );
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export async function uploadCreationImage(
  creationId: string,
  file: File,
  preferredName?: string
): Promise<UploadedMediaResult> {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in to upload photos to your account.');
  if (!user.emailVerified) throw new Error('Verify your email address before uploading photos.');
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file.');
  }

  const blob = await compressImageToBlob(file);
  if (blob.size > MAX_UPLOAD_BYTES) {
    throw new Error('Please choose an image smaller than 5 MB.');
  }

  const safeName = sanitizeFileSegment(preferredName || file.name || `photo-${Date.now()}.jpg`);
  const storagePath = `users/${user.uid}/creations/${creationId}/${Date.now()}-${safeName}`;
  const storageRef = ref(storage, storagePath);

  try {
    await uploadBytes(storageRef, blob, {
      contentType: blob.type || 'image/jpeg',
      cacheControl: 'public, max-age=31536000',
    });
    const url = await getDownloadURL(storageRef);
    return { url, storagePath };
  } catch (err) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code)
        : '';
    const status =
      typeof err === 'object' && err !== null && 'status_' in err
        ? Number((err as { status_?: unknown }).status_)
        : 0;
    if (
      code === 'storage/bucket-not-found' ||
      code === 'storage/project-not-found' ||
      (code === 'storage/unknown' && status === 404)
    ) {
      console.warn(
        `Firebase Storage bucket "${storage.app.options.storageBucket}" returned HTTP 404. Enable Storage in the Firebase Console and deploy storage.rules.`
      );
      throw new Error(
        'Photo storage is not enabled in Firebase Console for this project yet.'
      );
    }
    throw new Error('Could not upload photo right now. Please try again.');
  }
}

export async function uploadCreationDataUrl(
  creationId: string,
  dataUrl: string,
  name: string
): Promise<UploadedMediaResult> {
  const blob = dataUrlToBlob(dataUrl);
  const file = new File([blob], name, { type: blob.type || 'image/jpeg' });
  return uploadCreationImage(creationId, file, name);
}

export async function deleteCreationMedia(storagePath: string): Promise<void> {
  if (!storagePath) return;
  const user = auth.currentUser;
  if (!user || !storagePath.startsWith(`users/${user.uid}/`)) return;
  try {
    await deleteObject(ref(storage, storagePath));
  } catch {
    // Ignore already-deleted media objects
  }
}
