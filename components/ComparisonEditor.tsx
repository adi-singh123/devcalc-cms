"use client";

import { useState } from "react";
import { Field, ListField, StatusField } from "@/components/EditorFields";
import RichTextEditor from "@/components/RichTextEditor";
import SeoPreview from "@/components/SeoPreview";
import type { RecordData } from "@/components/Dashboard";

type Faq = { question: string; answer: string };
type Panel = "content" | "seo" | "details";

export default function ComparisonEditor({ value, busy, onSave, onDirty }: { value: RecordData; busy: boolean; onSave: (value: RecordData) => Promise<void>; onDirty: () => void }) {
  const [draft, setDraft] = useState<RecordData>(value); const [panel, setPanel] = useState<Panel>("content");
  const set = (key: string, next: unknown) => { onDirty(); setDraft((current) => ({ ...current, [key]: next })); };
  const faqs = (draft.faqs ?? []) as Faq[];
  const updateFaq = (index: number, patch: Partial<Faq>) => set("faqs", faqs.map((faq, i) => i === index ? { ...faq, ...patch } : faq));
  return <form className="stack" onSubmit={(event) => { event.preventDefault(); void onSave(draft); }}>
    <p className="muted">Edit the SEO and page content. The selected calculator type is code-owned so calculations remain reliable.</p>
    <div className="editor-tabs" role="tablist">{(["content", "seo", "details"] as const).map((item) => <button key={item} type="button" className={panel === item ? "active" : ""} onClick={() => setPanel(item)}>{item === "seo" ? "SEO" : item === "details" ? "Links & FAQ" : "Content"}</button>)}</div>
    {panel === "content" && <div className="stack"><p className="muted">Route: /compare/{String(draft.slug)}</p><Field label="Comparison name" value={draft.name} onChange={(next) => set("name", next)} required /><Field label="Short description" value={draft.description} onChange={(next) => set("description", next)} multiline required /><Field label="Calculator type" value={draft.comparison_type} onChange={(next) => set("comparison_type", next)} required hint="Use rent-vs-buy for the live Rent vs Buy calculator." /><div className="grid"><Field label="Left option" value={draft.left_label} onChange={(next) => set("left_label", next)} required /><Field label="Right option" value={draft.right_label} onChange={(next) => set("right_label", next)} required /></div><RichTextEditor label="Page content" value={String(draft.content_html ?? "")} onChange={(next) => set("content_html", next)} hint="Add your headings, explanatory text, examples, limitations and comparison table here." /></div>}
    {panel === "seo" && <div className="stack"><SeoPreview path={`/compare/${String(draft.slug)}`} title={String(draft.seo_title ?? "")} description={String(draft.seo_description ?? "")} /><Field label="SEO title" value={draft.seo_title} onChange={(next) => set("seo_title", next)} required /><Field label="Meta description" value={draft.seo_description} onChange={(next) => set("seo_description", next)} multiline required /><ListField label="Keywords" value={draft.seo_keywords} onChange={(next) => set("seo_keywords", next)} /></div>}
    {panel === "details" && <div className="stack"><ListField label="Related calculator slugs" value={draft.related_calculator_slugs} onChange={(next) => set("related_calculator_slugs", next)} hint="Choose existing calculator slugs, separated by commas." /><div className="row between"><h3>FAQ</h3><button type="button" onClick={() => set("faqs", [...faqs, { question: "", answer: "" }])}>Add question</button></div>{faqs.map((faq, index) => <div className="section stack" key={index}><Field label="Question" value={faq.question} onChange={(next) => updateFaq(index, { question: next })} /><Field label="Answer" value={faq.answer} onChange={(next) => updateFaq(index, { answer: next })} multiline /><button type="button" className="danger" onClick={() => set("faqs", faqs.filter((_, i) => i !== index))}>Remove question</button></div>)}</div>}
    <div className="editor-save"><StatusField value={draft.status} onChange={(next) => set("status", next)} /><button className="primary" disabled={busy} type="submit">{busy ? "Saving…" : `Save ${String(draft.status)}`}</button></div>
  </form>;
}
