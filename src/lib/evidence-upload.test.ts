import { describe, expect, it } from "vitest";
import { makeEvidenceStoragePath, validateEvidenceFile } from "@/lib/evidence-upload";

const jobId = "00000000-0000-4000-8000-000000000021";
const uuid = "00000000-0000-4000-8000-000000000054";

describe("job evidence upload safety", () => {
  it("uses the job ID as the first folder for Storage RLS and hides original filenames", () => {
    const path = makeEvidenceStoragePath(jobId, "jpg", "uploads", uuid);
    expect(path).toBe(`${jobId}/uploads/${uuid}.jpg`);
    expect(path).not.toContain("customer");
    expect(path.split("/")[0]).toBe(jobId);
    expect(makeEvidenceStoragePath(jobId, "jpg", "before-work/surveys", uuid))
      .toBe(`${jobId}/before-work/surveys/${uuid}.jpg`);
  });

  it("rejects forged path segments or unsupported filename extensions", () => {
    expect(() => makeEvidenceStoragePath("customer-name", "jpg", "uploads", uuid)).toThrow();
    expect(() => makeEvidenceStoragePath(jobId, "jpg", "../private", uuid)).toThrow();
    expect(() => makeEvidenceStoragePath(jobId, "jpg", "uploads", "my-file.jpg")).toThrow();
    expect(() => makeEvidenceStoragePath(jobId, "jpg.exe", "uploads", uuid)).toThrow();
  });

  it("accepts supported phone images and videos with controlled size and MIME", () => {
    expect(validateEvidenceFile({ type: "image/heic", size: 1024 })).toMatchObject({
      valid: true, extension: "heic", mediaType: "photo",
    });
    expect(validateEvidenceFile({ type: "video/quicktime", size: 2048 })).toMatchObject({
      valid: true, extension: "mov", mediaType: "video",
    });
    expect(validateEvidenceFile({ type: "image/jpeg", size: 0 })).toMatchObject({ valid: false });
    expect(validateEvidenceFile({ type: "application/pdf", size: 500 })).toMatchObject({ valid: false });
    expect(validateEvidenceFile({ type: "image/png", size: 21 * 1024 * 1024 })).toMatchObject({ valid: false });
    expect(validateEvidenceFile({ type: "video/mp4", size: 151 * 1024 * 1024 })).toMatchObject({ valid: false });
  });
});
