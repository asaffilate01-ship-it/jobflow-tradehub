import { useState } from "react";
import { Link } from "react-router-dom";
import { Building2, ClipboardList, Download, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { usePageMeta } from "@/hooks/use-page-meta";
import { projectCategories, categoryLabel } from "@/features/projects/catalog";
import { partnerKinds, partnerSources, initialPartnerBrief, buildPartnerBrief, type PartnerBriefInput } from "@/features/projects/partner-brief";

export default function CommercialPartnersPage() {
  usePageMeta("Property and commercial partners", "Prepare a property maintenance or construction work brief for internal review.");
  const [form, setForm] = useState(initialPartnerBrief);
  const [draft, setDraft] = useState<ReturnType<typeof buildPartnerBrief> | null>(null);
  const [error, setError] = useState("");
  const set = <K extends keyof PartnerBriefInput>(key: K, value: PartnerBriefInput[K]) => {
    setForm(previous => ({ ...previous, [key]: value }));
    setDraft(null);
    setError("");
  };
  const review = (event: React.FormEvent) => {
    event.preventDefault();
    try { setDraft(buildPartnerBrief(form)); setError(""); }
    catch (err) { setDraft(null); setError(err instanceof Error ? err.message : "Unable to prepare the brief."); }
  };
  const download = () => {
    if (!draft) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify(draft, null, 2)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "craftvaro-property-work-brief.json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const selectStyle = "w-full min-h-11 rounded-md border border-input bg-background p-2";
  return (
    <div className="space-y-6 py-4">
      <section className="rounded-2xl bg-primary text-primary-foreground p-6 md:p-10 space-y-4">
        <Building2 aria-hidden="true" className="h-9 w-9" />
        <p className="text-sm uppercase tracking-widest">Craftvaro property network</p>
        <h1 className="text-3xl md:text-4xl font-bold">Property and commercial partners</h1>
        <p className="max-w-2xl">Prepare repairs, void works, retrofit and planned maintenance for councils, housing providers, estate agents and property portfolios.</p>
        <p className="text-sm">This is a local work brief for internal review. It does not create a job, contact a trader, submit a tender or establish a connected partner account.</p>
      </section>
      <div className="grid lg:grid-cols-3 gap-5 items-start">
        <form onSubmit={review} className="glass-card p-4 sm:p-6 space-y-5 lg:col-span-2 min-w-0">
          <h2 className="text-xl font-semibold flex items-center gap-2"><ClipboardList className="h-5 w-5 text-primary" /> Prepare a work brief</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <label className="block space-y-1 text-sm">Organisation type
              <select className={selectStyle} value={form.organisationKind} onChange={e => set("organisationKind", e.target.value)}>
                {partnerKinds.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </label>
            <label className="block space-y-1 text-sm">Work source
              <select className={selectStyle} value={form.source} onChange={e => set("source", e.target.value)}>
                {partnerSources.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </label>
            <label className="block space-y-1 text-sm">Work category
              <select className={selectStyle} value={form.category} onChange={e => set("category", e.target.value)}>
                {projectCategories.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </label>
            <label className="block space-y-1 text-sm">Postcode district only
              <Input required maxLength={4} className="min-h-11" placeholder="AL1" value={form.district} onChange={e => set("district", e.target.value)} />
            </label>
            <label className="block space-y-1 text-sm">Number of properties
              <Input required type="number" min={1} max={500} step={1} className="min-h-11" value={form.propertyCount} onChange={e => set("propertyCount", e.target.value)} />
            </label>
            <label className="block space-y-1 text-sm">Priority
              <select className={selectStyle} value={form.priority} onChange={e => set("priority", e.target.value)}>
                <option value="planned">Planned work</option>
                <option value="priority">Priority, non-emergency</option>
              </select>
            </label>
          </div>
          <label className="block space-y-1 text-sm">Work scope
            <Textarea required minLength={10} maxLength={1000} rows={5} value={form.scope} onChange={e => set("scope", e.target.value)} placeholder="Describe the work, approximate quantities and evidence needed. Do not include tenant names, addresses or contact details." />
          </label>
          <label className="flex items-start gap-3 text-sm"><input type="checkbox" className="mt-1" checked={form.evidence} onChange={e => set("evidence", e.target.checked)} /> Request a completion evidence pack</label>
          {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}
          <div className="flex flex-wrap gap-3">
            <Button className="min-h-11" type="submit">Review work brief</Button>
            <Button className="min-h-11" type="button" variant="outline" onClick={() => { setForm(initialPartnerBrief); setDraft(null); setError(""); }}>Reset</Button>
          </div>
        </form>
        <aside className="glass-card p-5 space-y-4">
          <ShieldCheck className="h-6 w-6 text-primary" aria-hidden="true" />
          <h2 className="text-lg font-semibold">Before commissioning work</h2>
          <p className="text-sm text-muted-foreground">Confirm procurement authority, insurance, trade credentials, scope, funding and access arrangements. Emergency issues must follow your emergency response procedure, not this planner.</p>
          <p className="text-sm text-muted-foreground">Gabley, Gabley Retrofit, Domureva, Immoviq and Dokuvera can be recorded as the source of a brief. Selecting one does not connect to its account or transmit records.</p>
          <Button asChild variant="outline" className="w-full"><Link to="/marketplace">Find contractors</Link></Button>
          <Button asChild variant="outline" className="w-full"><Link to="/property-projects">Property project types</Link></Button>
        </aside>
      </div>
      {draft && <section className="glass-card p-4 sm:p-6 space-y-4" aria-labelledby="brief-preview">
        <h2 id="brief-preview" className="text-xl font-semibold">Work brief ready for review</h2>
        <p role="status" className="text-sm text-muted-foreground">Draft only — nothing has been sent or saved to Craftvaro.</p>
        <dl className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
          <div><dt className="text-muted-foreground">Category</dt><dd className="font-medium">{categoryLabel(draft.project_category)}</dd></div>
          <div><dt className="text-muted-foreground">District</dt><dd className="font-medium">{draft.postcode_district}</dd></div>
          <div><dt className="text-muted-foreground">Properties</dt><dd className="font-medium">{draft.property_count}</dd></div>
          <div><dt className="text-muted-foreground">Evidence pack</dt><dd className="font-medium">{draft.evidence_pack_requested ? "Requested" : "Not requested"}</dd></div>
        </dl>
        <Textarea readOnly aria-label="Reviewable work brief JSON" rows={8} value={JSON.stringify(draft, null, 2)} className="font-mono text-xs" />
        <div className="flex flex-wrap gap-3">
          <Button onClick={download} className="min-h-11 gap-2"><Download aria-hidden="true" className="h-4 w-4" /> Download draft</Button>
          {draft.property_count === 1 && <Button asChild variant="outline" className="min-h-11"><Link to={`/post-job?category=${draft.project_category}`}>Start a single-property job</Link></Button>}
        </div>
        <p className="text-xs text-muted-foreground">Review the exported brief before sharing it with authorised colleagues. Starting a job opens the standard posting flow; this brief is not submitted automatically.</p>
      </section>}
    </div>
  );
}
