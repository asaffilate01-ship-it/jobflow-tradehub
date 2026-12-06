import { useState, useRef, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Camera, Upload, FolderOpen, Image, Video, ChevronRight, Loader2,
  ArrowLeft, Download,
} from "lucide-react";
import { EVIDENCE_PHASES, EVIDENCE_SUBFOLDERS } from "@/lib/evidence-constants";
import { makeEvidenceStoragePath, validateEvidenceFile } from "@/lib/evidence-upload";

type MediaItem = {
  id: string;
  storage_path: string;
  media_type: string;
  captured_at: string | null;
  created_at: string;
};

/** Folder view for a single job's evidence */
const SiteEvidenceProjectPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { jobId } = useParams();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [jobTitle, setJobTitle] = useState("");
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!user || !jobId) return;
    const load = async () => {
      const [{ data: job }, { data: mediaData }] = await Promise.all([
        supabase.from("jobs").select("title, address_line1, postcode").eq("id", jobId).single(),
        supabase.from("job_media").select("id, storage_path, media_type, captured_at, created_at").eq("job_id", jobId).order("created_at", { ascending: false }),
      ]);
      if (job) setJobTitle(`${job.title} — ${job.address_line1}, ${job.postcode}`);
      setMedia((mediaData as MediaItem[]) ?? []);
      setLoading(false);
    };
    load();

    // Realtime
    const channel = supabase
      .channel(`evidence-project-${jobId}`)
      .on("postgres_changes", {
        event: "*", schema: "public", table: "job_media",
        filter: `job_id=eq.${jobId}`,
      }, () => load())
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user, jobId]);

  // Count media per phase and per phase/subfolder
  const phaseCounts: Record<string, number> = {};
  const subfolderCounts: Record<string, Record<string, number>> = {};
  media.forEach((m) => {
    const pathParts = m.storage_path.split("/");
    // path: {jobId}/{phase}/{subfolder}/{file} or legacy {jobId}/{phase}/{file}
    const phase = pathParts.length >= 2 ? pathParts[1] : "other";
    const sub = pathParts.length >= 4 ? pathParts[2] : "";
    phaseCounts[phase] = (phaseCounts[phase] || 0) + 1;
    if (sub) {
      if (!subfolderCounts[phase]) subfolderCounts[phase] = {};
      subfolderCounts[phase][sub] = (subfolderCounts[phase][sub] || 0) + 1;
    }
  });

  const imageCount = media.filter((m) => m.media_type === "photo").length;
  const videoCount = media.filter((m) => m.media_type === "video").length;

  // File upload handler
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files?.length || !jobId || !user) return;

    setUploading(true);
    let saved = 0;
    let failed = 0;
    try {
      for (const file of Array.from(files)) {
        const checked = validateEvidenceFile(file);
        if ("reason" in checked) {
          failed += 1;
          toast.error(checked.reason);
          continue;
        }

        const fileName = makeEvidenceStoragePath(jobId, checked.extension);
        const { error: uploadErr } = await supabase.storage
          .from("job-evidence")
          .upload(fileName, file, { contentType: checked.contentType });

        if (uploadErr) {
          failed += 1;
          toast.error(`Evidence upload failed: ${uploadErr.message}`);
          continue;
        }

        const { error: dbErr } = await supabase.from("job_media").insert({
          job_id: jobId,
          uploaded_by: user.id,
          storage_path: fileName,
          media_type: checked.mediaType,
          captured_at: new Date().toISOString(),
        });
        if (dbErr) {
          failed += 1;
          await supabase.storage.from("job-evidence").remove([fileName]);
          toast.error("A file uploaded but its evidence record could not be saved.");
          continue;
        }
        saved += 1;
      }

      if (saved) {
        toast.success(`${saved} evidence file${saved === 1 ? "" : "s"} saved.`);
        const { data, error: refreshErr } = await supabase.from("job_media")
          .select("id, storage_path, media_type, captured_at, created_at")
          .eq("job_id", jobId).order("created_at", { ascending: false });
        if (refreshErr) toast.warning("Evidence saved, but the folder view could not refresh.");
        else setMedia((data as MediaItem[]) ?? []);
      }
      if (failed) toast.warning(`${failed} file${failed === 1 ? "" : "s"} could not be saved.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Upload could not be completed.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <input
        ref={fileInputRef}
        type="file"
        aria-label="Choose site evidence photos or videos"
        accept="image/*,video/*"
        multiple
        className="hidden"
        onChange={handleFileUpload}
      />

      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate("/site-evidence")}
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="min-w-0">
          <h1 className="text-lg font-bold truncate">{jobTitle}</h1>
        </div>
      </div>

      {/* Stats */}
      <div className="glass-card p-5">
        <div className="flex gap-3 flex-wrap">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-secondary text-xs font-medium">
            <Image className="w-3 h-3 text-primary" /> {imageCount} Photos
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-secondary text-xs font-medium">
            <Video className="w-3 h-3 text-primary" /> {videoCount} Videos
          </div>
        </div>
      </div>

      {/* Action buttons */}
      <div className="grid grid-cols-2 gap-3">
        <Button className="h-14 text-base gap-3 font-semibold" onClick={() => navigate(`/site-evidence/${jobId}/camera`)}>
          <Camera className="w-5 h-5" /> Open Camera
        </Button>
        <Button
          variant="outline"
          className="h-14 text-base gap-3"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
        >
          {uploading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Upload className="w-5 h-5" />}
          Upload Files
        </Button>
      </div>

      {/* Folders */}
      <div className="space-y-3">
        <h2 className="text-lg font-semibold flex items-center gap-2">
          <FolderOpen className="w-5 h-5" /> Evidence Folders
        </h2>

        {/* All media */}
        <motion.button
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          className="w-full glass-card p-4 text-left hover:border-primary/20 transition-colors"
          onClick={() => navigate(`/site-evidence/${jobId}/gallery`)}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-primary/10 rounded-lg flex items-center justify-center">
                <Image className="w-4 h-4 text-primary" />
              </div>
              <div>
                <p className="font-medium text-sm">All Evidence</p>
                <p className="text-xs text-muted-foreground">{media.length} items</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </div>
        </motion.button>

        {/* Phase folders */}
        {EVIDENCE_PHASES.map((phase, i) => {
          const count = phaseCounts[phase.value] || 0;
          const subs = subfolderCounts[phase.value] || {};
          return (
            <div key={phase.value} className="space-y-1.5">
              <motion.button
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: (i + 1) * 0.04 }}
                className="w-full glass-card p-4 text-left hover:border-primary/20 transition-colors"
                onClick={() => navigate(`/site-evidence/${jobId}/gallery?phase=${phase.value}`)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 bg-secondary rounded-lg flex items-center justify-center">
                      <FolderOpen className="w-4 h-4 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium text-sm">{phase.label}</p>
                      <p className="text-xs text-muted-foreground">{count} items</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                </div>
              </motion.button>

              {/* Nested subfolders */}
              {EVIDENCE_SUBFOLDERS.map((sub) => {
                const subCount = subs[sub.value] || 0;
                return (
                  <motion.button
                    key={`${phase.value}-${sub.value}`}
                    initial={{ opacity: 0, x: -5 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: (i + 1) * 0.04 + 0.02 }}
                    className="w-full ml-6 glass-card p-3 text-left hover:border-primary/20 transition-colors"
                    style={{ width: "calc(100% - 1.5rem)" }}
                    onClick={() => navigate(`/site-evidence/${jobId}/gallery?phase=${phase.value}&sub=${sub.value}`)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 bg-muted rounded-md flex items-center justify-center">
                          <FolderOpen className="w-3.5 h-3.5 text-muted-foreground" />
                        </div>
                        <div>
                          <p className="font-medium text-xs">{sub.label}</p>
                          <p className="text-[10px] text-muted-foreground">{subCount} items</p>
                        </div>
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />
                    </div>
                  </motion.button>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default SiteEvidenceProjectPage;
