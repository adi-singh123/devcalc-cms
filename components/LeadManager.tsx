"use client";

import { useEffect, useState } from "react";

type Lead = { id: number; name: string; city: string; phone: string; email: string; loan_amount: number; annual_interest_rate: number; tenure_years: number; estimated_emi: number; status: string; created_at: string };
const statuses = ["new", "contacted", "qualified", "closed", "spam"];
const money = (value: number) => `₹${Math.round(Number(value)).toLocaleString("en-IN")}`;

export default function LeadManager() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<number | null>(null);

  useEffect(() => {
    fetch("/api/leads", { cache: "no-store" }).then(async (response) => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not load leads.");
      setLeads(data.leads);
    }).catch((reason) => setError(reason instanceof Error ? reason.message : "Could not load leads.")).finally(() => setLoading(false));
  }, []);

  async function changeStatus(id: number, status: string) {
    setUpdating(id); setError("");
    try {
      const response = await fetch(`/api/leads/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not update lead.");
      setLeads((current) => current.map((lead) => lead.id === id ? { ...lead, status } : lead));
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not update lead."); }
    finally { setUpdating(null); }
  }

  if (loading) return <p className="muted">Loading private enquiries…</p>;
  return <div>
    <h2>Home-loan assistance enquiries</h2>
    <p className="muted">Private contact details submitted from the EMI calculator. Do not export, sell, or share these details without the person’s consent.</p>
    {error && <p className="error" role="alert">{error}</p>}
    {!leads.length ? <p className="muted">No enquiries yet.</p> : <div className="lead-table"><table><thead><tr><th>Person</th><th>Contact</th><th>EMI estimate</th><th>Submitted</th><th>Status</th></tr></thead><tbody>{leads.map((lead) => <tr key={lead.id}><td><strong>{lead.name}</strong><br /><span className="muted">{lead.city}</span></td><td><a href={`tel:${lead.phone}`}>{lead.phone}</a><br /><a href={`mailto:${lead.email}`}>{lead.email}</a></td><td>{money(lead.loan_amount)} at {lead.annual_interest_rate}% for {lead.tenure_years}y<br /><strong>{money(lead.estimated_emi)}/month</strong></td><td>{new Date(lead.created_at).toLocaleString("en-IN")}</td><td><select aria-label={`Status for ${lead.name}`} disabled={updating === lead.id} value={lead.status} onChange={(event) => changeStatus(lead.id, event.target.value)}>{statuses.map((status) => <option key={status} value={status}>{status[0].toUpperCase() + status.slice(1)}</option>)}</select></td></tr>)}</tbody></table></div>}
  </div>;
}
