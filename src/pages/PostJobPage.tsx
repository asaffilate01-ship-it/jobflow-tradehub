import { useState } from "react";
import { projectCategories, fundingStages, planningStages, humanise, validBudget } from "@/features/projects/catalog";
import { useSearchParams } from "react-router-dom";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useCountry } from "@/contexts/CountryContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { supabase } from "@/integrations/supabase/client";
import { logAudit } from "@/lib/audit";
import { notify, notifyRole } from "@/lib/notify";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  Wrench, Zap, HardHat, Home, Grid3X3, Hammer, BrickWall,
  Paintbrush, Flame, TreePine, ArrowRight, ArrowLeft, CheckCircle, MapPin,
  Truck, Trash2, SprayCan,
} from "lucide-react";
import type { Database } from "@/integrations/supabase/types";
import { usePageMeta } from "@/hooks/use-page-meta";
import { privateJobLeadAlert } from "@/lib/private-job-alert";
import { findJobBriefPrivateDetails, privacySignalLabels } from "@/lib/job-brief-privacy";

type TradeType = Database["public"]["Enums"]["trade_type"];

const trades: { slug: TradeType; label: string; icon: any }[] = [
  { slug: "plumber", label: "Plumber", icon: Wrench },
  { slug: "electrician", label: "Electrician", icon: Zap },
  { slug: "builder", label: "Builder", icon: HardHat },
  { slug: "roofer", label: "Roofer", icon: Home },
  { slug: "tiler", label: "Tiler", icon: Grid3X3 },
  { slug: "carpenter", label: "Carpenter", icon: Hammer },
  { slug: "bricklayer", label: "Bricklayer", icon: BrickWall },
  { slug: "plasterer", label: "Plasterer", icon: HardHat },
  { slug: "painter", label: "Painter", icon: Paintbrush },
  { slug: "gas_engineer", label: "Gas Engineer", icon: Flame },
  { slug: "landscaper", label: "Landscaper", icon: TreePine },
  { slug: "removals", label: "Removals", icon: Truck },
  { slug: "rubbish_collection", label: "Rubbish Collection", icon: Trash2 },
  { slug: "cleaner", label: "Cleaner", icon: SprayCan },
  { slug: "other", label: "Other", icon: Hammer },
];

const stepVariants = {
  enter: { opacity: 0, x: 40 },
  center: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -40 },
};

const PostJobPage = () => {
  usePageMeta("Post a job for free", "Describe your project and get quotes from vetted local tradespeople on Craftvaro.");
  const { user } = useAuth();
  const { country } = useCountry();
  const { lang } = useLanguage();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [reviewConfirmed, setReviewConfirmed] = useState(false);
  const reduceMotion = useReducedMotion();

  const [form, setForm] = useState({
    project_category: projectCategories.find(c => c.value === params.get("category"))?.value ?? "maintenance",
    funding_stage: "self_funded", planning_stage: "unknown", planning_reference: "", council_name: "", required_credentials: "", scope_notes: "", site_visit_required: false,
    trade: "" as TradeType | "",
    title: "",
    description: "",
    address_line1: "",
    city: "",
    postcode: "",
    budget_min: "",
    budget_max: "",
    target_start_date: "",
  });

  const set = (field: string, value: string | boolean) => setForm((f) => ({ ...f, [field]: value }));
  // This only inspects customer-authored project text. The dedicated address
  // fields are retained for fulfilment and remain subject to database RLS.
  const briefPrivacySignals = findJobBriefPrivateDetails(
    form.title, form.description, form.scope_notes,
  );
  const briefHasPrivateDetails = briefPrivacySignals.length > 0;

  const privacyReminder = briefHasPrivateDetails ? (
    <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm leading-6">
      <strong>Move private details into the dedicated address step</strong>
      <p className="mt-1 text-muted-foreground">
        This project text appears to include {briefPrivacySignals.map(signal => privacySignalLabels[signal]).join(", ")}.
        Remove contact details and exact locations from your title, description or scope before continuing.
      </p>
      <p className="mt-1 text-xs text-muted-foreground">
        This local check is a helpful prompt, not a guarantee that all personal information is detected.
      </p>
    </div>
  ) : null;

  const canNext = () => {
    if (step === 0) return !!form.trade;
    if (step === 1) return !!form.title.trim() && !briefHasPrivateDetails;
    if (step === 2) return !briefHasPrivateDetails;
    if (step === 3) return !!form.address_line1.trim() && !!form.city.trim() && !!form.postcode.trim();
    if (step === 5) return reviewConfirmed && !briefHasPrivateDetails;
    return validBudget(form.budget_min, form.budget_max);
  };

  const handleSubmit = async () => {
    if (country === "DE") { toast.error(lang === "de" ? "Aufträge für Deutschland können noch nicht eingestellt werden" : "German job posting is not yet available"); return; }
    if (!user || submitting) return;
    if (briefHasPrivateDetails) {
      toast.error("Remove contact information and exact locations from project text before posting.");
      return;
    }
    if (!form.trade || !form.title.trim() || !form.address_line1.trim() || !form.city.trim() || !form.postcode.trim() || !validBudget(form.budget_min, form.budget_max) || !reviewConfirmed) {
      toast.error("Review and confirm the job details before posting.");
      return;
    }
    setSubmitting(true);
    const { data: inserted, error } = await supabase.from("jobs").insert({
      project_category: form.project_category, funding_stage: form.funding_stage, planning_stage: form.planning_stage,
      planning_reference: form.planning_reference.trim() || null, council_name: form.council_name.trim() || null, required_credentials: form.required_credentials.trim() || null, scope_notes: form.scope_notes.trim() || null, site_visit_required: form.site_visit_required,
      customer_profile_id: user.id,
      requested_trade: form.trade as TradeType,
      title: form.title,
      description: form.description || null,
      address_line1: form.address_line1,
      city: form.city,
      postcode: form.postcode,
      budget_min: form.budget_min ? Number(form.budget_min) : null,
      budget_max: form.budget_max ? Number(form.budget_max) : null,
      target_start_date: form.target_start_date || null,
    }).select("id").single();

    if (error) {
      toast.error("Failed to post job: " + error.message);
      setSubmitting(false);
      return;
    }

    // Broadcasts must never include free-text job titles, complete postcodes,
    // street addresses or customer contact details. RLS governs the job itself.
    const safeAlert = privateJobLeadAlert();
    await notifyRole({
      audienceRole: "trade",
      jobId: inserted?.id,
      title: safeAlert.title,
      body: safeAlert.body,
      link: inserted?.id ? `/jobs/${inserted.id}` : "/jobs",
      type: "job_posted",
    });
    await notify({
      recipientId: user.id,
      title: "Job posted",
      body: `"${form.title}" is live. You'll be notified as quotes come in.`,
      link: inserted?.id ? `/jobs/${inserted.id}` : "/my-projects",
      type: "job",
    });
    await logAudit({ action: "job.create", entityType: "job", entityId: inserted?.id, metadata: { trade: form.trade, city: form.city } });

    toast.success("Job posted. Eligible tradespeople can review your request.");
    navigate("/my-projects");
  };

  const steps = [
    // Step 0 — Choose trade
    <div className="space-y-6">
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold">What kind of work do you need?</h2>
        <p className="text-muted-foreground">Select the trade that best matches your project</p>
      </div>
      <label className="block max-w-2xl mx-auto space-y-2">Project category<select className="w-full rounded-md border bg-background p-3" value={form.project_category} onChange={e => set("project_category", e.target.value)}>{projectCategories.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}</select></label>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-w-2xl mx-auto">
        {trades.map(({ slug, label, icon: Icon }) => (
          <button
            key={slug}
            type="button"
            aria-pressed={form.trade === slug}
            onClick={() => set("trade", slug)}
            className={`glass-card p-4 text-center space-y-2 transition-all ${
              form.trade === slug
                ? "border-primary bg-primary/10 ring-1 ring-primary/30"
                : "hover:border-primary/20"
            }`}
          >
            <Icon className={`h-6 w-6 mx-auto ${form.trade === slug ? "text-primary" : "text-muted-foreground"}`} />
            <span className="text-sm font-medium">{label}</span>
          </button>
        ))}
      </div>
    </div>,

    // Step 1 — Describe
    <div className="space-y-6 max-w-lg mx-auto">
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold">Tell us about your project</h2>
        <p className="text-muted-foreground">Be specific so traders can give accurate quotes</p>
      </div>
      <div className="space-y-4">
        <div>
          <label className="text-sm font-medium text-foreground mb-1.5 block">Job title *</label>
          <Input placeholder="e.g. Kitchen refit, Boiler replacement…" value={form.title} onChange={(e) => set("title", e.target.value)} className="h-12" />
        </div>
        <div>
          <label className="text-sm font-medium text-foreground mb-1.5 block">Description</label>
          <Textarea placeholder="Describe the work needed, room sizes, materials preferred…" value={form.description} onChange={(e) => set("description", e.target.value)} rows={5} />
        </div>
        {privacyReminder}
      </div>
    </div>,

    // Project brief keeps funding and approval claims explicitly customer-reported.
    <div className="max-w-xl mx-auto space-y-5">
      <h2 className="text-2xl font-bold">Scope, permissions & funding</h2>
      <p className="text-sm text-muted-foreground">Approval and funding details are provided by you and must be verified before work begins. Do not include medical records, bank details or private grant documents.</p>
      <label className="block space-y-2">Funding stage<select className="w-full border rounded-md p-3 bg-background" value={form.funding_stage} onChange={e => set("funding_stage", e.target.value)}>{fundingStages.map(v => <option key={v} value={v}>{humanise(v)}</option>)}</select></label>
      <label className="block space-y-2">Planning stage<select className="w-full border rounded-md p-3 bg-background" value={form.planning_stage} onChange={e => set("planning_stage", e.target.value)}>{planningStages.map(v => <option key={v} value={v}>{humanise(v)}</option>)}</select></label>
      <label className="block space-y-2">Council / administering body<Input value={form.council_name} onChange={e => set("council_name", e.target.value)} /></label>
      <label className="block space-y-2">Planning reference<Input value={form.planning_reference} onChange={e => set("planning_reference", e.target.value)} /></label>
      <label className="block space-y-2">Required credentials<Textarea value={form.required_credentials} onChange={e => set("required_credentials", e.target.value)} placeholder="Relevant trade qualifications, retrofit certification or named council framework" /></label>
      <label className="block space-y-2">Work packages and scope<Textarea value={form.scope_notes} onChange={e => set("scope_notes", e.target.value)} placeholder="Rooms, dimensions, access, programme and separate trades required" /></label>
      {privacyReminder}
      <label className="flex gap-3 items-center"><input type="checkbox" checked={form.site_visit_required} onChange={e => set("site_visit_required", e.target.checked)} />Site visit needed before a final quotation</label>
      {form.project_category === "adaptations" && <p className="text-sm text-muted-foreground">For grant-funded adaptations, agree the assessment, scope and approval with the council before starting work.</p>}
    </div>,

    // Step 2 — Location
    <div className="space-y-6 max-w-lg mx-auto">
      <div className="text-center space-y-2">
        <MapPin className="h-8 w-8 text-primary mx-auto" />
        <h2 className="text-2xl font-bold">Where is the work?</h2>
        <p className="text-muted-foreground">We'll match you with nearby tradespeople</p>
      </div>
      <div className="space-y-4">
        <div>
          <label className="text-sm font-medium text-foreground mb-1.5 block">Address *</label>
          <Input placeholder="Street address" value={form.address_line1} onChange={(e) => set("address_line1", e.target.value)} className="h-12" autoComplete="street-address" />
          <p className="mt-2 text-xs text-muted-foreground" role="note">
            Your exact job location is needed for site work. Avoid putting names,
            phone numbers, door codes or private contact details in the project title and description.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-sm font-medium text-foreground mb-1.5 block">City *</label>
            <Input placeholder="City" value={form.city} onChange={(e) => set("city", e.target.value)} className="h-12" />
          </div>
          <div>
            <label className="text-sm font-medium text-foreground mb-1.5 block">Postcode *</label>
            <Input placeholder="Postcode" value={form.postcode} onChange={(e) => set("postcode", e.target.value)} className="h-12" />
          </div>
        </div>
      </div>
    </div>,

    // Step 3 — Budget & date
    <div className="space-y-6 max-w-lg mx-auto">
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold">Budget & timeline</h2>
        <p className="text-muted-foreground">Optional — helps traders tailor their quotes</p>
      </div>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-sm font-medium text-foreground mb-1.5 block">Min budget (£)</label>
            <Input type="number" placeholder="500" value={form.budget_min} onChange={(e) => set("budget_min", e.target.value)} className="h-12" />
          </div>
          <div>
            <label className="text-sm font-medium text-foreground mb-1.5 block">Max budget (£)</label>
            <Input type="number" placeholder="2000" value={form.budget_max} onChange={(e) => set("budget_max", e.target.value)} className="h-12" />
          </div>
        </div>
        <div>
          <label className="text-sm font-medium text-foreground mb-1.5 block">Preferred start date</label>
          <Input type="date" value={form.target_start_date} onChange={(e) => set("target_start_date", e.target.value)} className="h-12" />
        </div>
      </div>
    </div>,

    // Review screen — user explicitly confirms what will be saved. The current
    // production RLS policy is not yet the planned address-private lead model.
    <div className="mx-auto max-w-xl space-y-5">
      <div className="space-y-2">
        <h2 className="text-2xl font-bold">Review your job request</h2>
        <p className="text-sm text-muted-foreground">Check the details before sending this request to eligible tradespeople.</p>
      </div>
      <section className="glass-card space-y-4 p-5 sm:p-6" aria-label="Job request summary">
        <dl className="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-x-4 gap-y-3 text-sm">
          <dt className="text-muted-foreground">Trade</dt>
          <dd className="font-medium capitalize">{form.trade.replace(/_/g, " ")}</dd>
          <dt className="text-muted-foreground">Work</dt>
          <dd className="break-words font-medium">{form.title}</dd>
          <dt className="text-muted-foreground">Project category</dt>
          <dd>{projectCategories.find(c => c.value === form.project_category)?.label ?? form.project_category}</dd>
          <dt className="text-muted-foreground">Site location</dt>
          <dd className="break-words">{form.address_line1}, {form.city} {form.postcode}</dd>
          <dt className="text-muted-foreground">Budget</dt>
          <dd>{form.budget_min || form.budget_max ? `£${form.budget_min || "?"} – £${form.budget_max || "?"}` : "Not specified"}</dd>
          <dt className="text-muted-foreground">Start date</dt>
          <dd>{form.target_start_date || "Flexible"}</dd>
        </dl>
      </section>
      <div className="rounded-xl border border-border bg-secondary/40 p-4 text-sm leading-6">
        <strong>Privacy and access</strong>
        <p className="mt-1 text-muted-foreground">
          This request includes your exact address. Craftvaro currently makes project records
          available to eligible tradespeople; further address-access restrictions are being prepared.
          Avoid including phone numbers, door codes or other private details in the job title or description.
        </p>
      </div>
      {privacyReminder}
      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border p-4 text-sm leading-6">
        <input
          type="checkbox"
          checked={reviewConfirmed}
          onChange={e => setReviewConfirmed(e.target.checked)}
          className="mt-1 h-5 w-5 shrink-0 accent-primary"
        />
        <span>I have checked this request and understand that eligible tradespeople may view project details.</span>
      </label>
    </div>,
  ];

  const totalSteps = steps.length;

  // Existing job fields, matching and pricing are UK-specific. Country is only
  // the visitor's display choice: never turn that into a false German order.
  if (country === "DE") {
    return (
      <main className="container max-w-2xl py-12">
        <section role="status" className="glass-card-elevated p-6 sm:p-8">
          <h1 className="text-2xl font-bold tracking-tight">{lang === "de" ? "Aufträge für Deutschland noch nicht verfügbar" : "German job posting is not yet open"}</h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            {lang === "de"
              ? "Die aktuelle Auftragserfassung, Preisangaben, Qualifikationsprüfung und Benachrichtigungen sind für das Vereinigte Königreich eingerichtet. Deutsche Aufträge werden erst nach Prüfung der lokalen Registrierung, Währung, Vorschriften und Disposition freigeschaltet."
              : "The current posting, quote budgets, trade credentials and notification routes are built for the UK. German jobs will be enabled only after local onboarding, currency, compliance and dispatch checks are in place."}
          </p>
          <Button asChild className="mt-6"><Link to="/marketplace">{lang === "de" ? "Handwerker in Deutschland ansehen" : "Explore German trades"}</Link></Button>
        </section>
      </main>
    );
  }

  return (
    <div className="min-h-[70vh] flex flex-col">
      {/* Progress bar */}
      <div className="w-full max-w-2xl mx-auto mb-8 px-4">
        <div className="flex items-center gap-2" aria-hidden="true">
          {Array.from({ length: totalSteps }).map((_, i) => (
            <div
              key={i}
              className={`h-1.5 flex-1 rounded-full transition-colors ${
                i <= step ? "bg-primary" : "bg-secondary"
              }`}
            />
          ))}
        </div>
        <p className="text-xs text-muted-foreground mt-2 text-center" role="status" aria-live="polite">
          Step {step + 1} of {totalSteps}
        </p>
      </div>

      {/* Step content */}
      <div className="flex-1 px-4">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            variants={reduceMotion ? undefined : stepVariants}
            initial={reduceMotion ? false : "enter"}
            animate={reduceMotion ? undefined : "center"}
            exit={reduceMotion ? undefined : "exit"}
            transition={{ duration: reduceMotion ? 0 : 0.3 }}
          >
            {steps[step]}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Navigation */}
      <div className="sticky bottom-0 z-20 mx-auto mt-10 flex w-full max-w-2xl justify-between gap-3 border-t border-border/60 bg-background/95 px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur md:static md:border-0 md:bg-transparent md:py-8">
        <Button
          variant="outline"
          onClick={() => setStep((s) => s - 1)}
          disabled={step === 0}
          className="min-h-11 gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>

        {step < totalSteps - 1 ? (
          <Button onClick={() => setStep((s) => s + 1)} disabled={!canNext()} className="min-h-11 gap-2 font-semibold">
            Continue
            <ArrowRight className="h-4 w-4" />
          </Button>
        ) : (
          <Button onClick={handleSubmit} disabled={submitting || !canNext()} className="min-h-11 gap-2 font-semibold">
            {submitting ? "Posting…" : "Post Job"}
            <CheckCircle className="h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  );
};

export default PostJobPage;
