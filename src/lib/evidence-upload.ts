/**
 * Craftvaro job-evidence Storage paths must begin with the job UUID:
 * the project-party Storage RLS policy authorises that prefix, not userId/.
 * Never put a user's original filename in Storage (it can contain private data).
 */
export const EVIDENCE_MAX_IMAGE_BYTES = 20 * 1024 * 1024;
export const EVIDENCE_MAX_VIDEO_BYTES = 150 * 1024 * 1024;

const supportedMedia: Record<string, { extension: string; mediaType: "photo" | "video"; maxBytes: number }> = {
  "image/jpeg": { extension: "jpg", mediaType: "photo", maxBytes: EVIDENCE_MAX_IMAGE_BYTES },
  "image/png": { extension: "png", mediaType: "photo", maxBytes: EVIDENCE_MAX_IMAGE_BYTES },
  "image/webp": { extension: "webp", mediaType: "photo", maxBytes: EVIDENCE_MAX_IMAGE_BYTES },
  "image/heic": { extension: "heic", mediaType: "photo", maxBytes: EVIDENCE_MAX_IMAGE_BYTES },
  "image/heif": { extension: "heif", mediaType: "photo", maxBytes: EVIDENCE_MAX_IMAGE_BYTES },
  "video/mp4": { extension: "mp4", mediaType: "video", maxBytes: EVIDENCE_MAX_VIDEO_BYTES },
  "video/webm": { extension: "webm", mediaType: "video", maxBytes: EVIDENCE_MAX_VIDEO_BYTES },
  "video/quicktime": { extension: "mov", mediaType: "video", maxBytes: EVIDENCE_MAX_VIDEO_BYTES },
};
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FOLDER = /^[a-z0-9_-]{1,64}$/i;

export type EvidenceValidation =
  | { valid: true; extension: string; mediaType: "photo" | "video"; contentType: string }
  | { valid: false; reason: string };

export function validateEvidenceFile(file: Pick<File, "type" | "size">): EvidenceValidation {
  const contentType = file.type.toLowerCase().trim();
  const media = supportedMedia[contentType];
  if (!media) return { valid: false, reason: "Choose a supported image (JPEG, PNG, WebP, HEIC) or video (MP4, MOV, WebM)." };
  if (!Number.isFinite(file.size) || file.size <= 0) return { valid: false, reason: "This file is empty or invalid." };
  if (file.size > media.maxBytes) {
    const limitMB = Math.round(media.maxBytes / (1024 * 1024));
    return { valid: false, reason: `File exceeds the ${limitMB} MB upload limit.` };
  }
  return { valid: true, ...media, contentType };
}

/**
 * Never use customer names, street details, or the original filename in paths.
 * Evidence phases are a folder taxonomy, not authorisation.
 */
export function makeEvidenceStoragePath(
  jobId: string,
  extension: string,
  phase = "uploads",
  uniqueId: string = crypto.randomUUID(),
): string {
  const phaseSegments = phase.split("/");
  if (
    !UUID.test(jobId) ||
    !UUID.test(uniqueId) ||
    phaseSegments.length < 1 ||
    phaseSegments.length > 2 ||
    phaseSegments.some((segment) => !FOLDER.test(segment)) ||
    !/^[a-z0-9]{2,5}$/.test(extension)
  ) {
    throw new Error("Invalid evidence upload path");
  }
  return `${jobId}/${phase}/${uniqueId}.${extension}`;
}
