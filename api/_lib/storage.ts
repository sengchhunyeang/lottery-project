// Neon Object Storage through files-sdk. Endpoint, region and credentials come
// from the AWS_* env vars that `neon deploy` / `neon env pull` provide.
import { Files } from 'files-sdk';
import { neon } from 'files-sdk/neon';

export const BUCKET = 'uploads'; // declared in neon.ts (private)

let files: Files | undefined;

export function getFiles(): Files {
  if (!files) {
    if (!process.env.AWS_ENDPOINT_URL_S3) throw new Error('AWS_ENDPOINT_URL_S3 is not set');
    files = new Files({ adapter: neon({ bucket: BUCKET }) });
  }
  return files;
}

// The app stores this URL on a product; /api/file turns it into a short-lived
// presigned link each time the image is requested.
export function fileUrl(key: string): string {
  return `/api/file?key=${encodeURIComponent(key)}`;
}
