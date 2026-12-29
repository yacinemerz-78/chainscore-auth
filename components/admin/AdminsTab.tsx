"use client";
/** Onglet « Administrateurs » : qui a accès à cet espace, ajout et retrait par les propriétaires. */
import { useCallback, useEffect, useState } from "react";
import { Shield, ShieldCheck, Trash2, UserPlus } from "lucide-react";

interface Data { owners: string[]; admins: { id: string; email: string; full_name: string | null }[]; can_edit: boolean; me: string }

const card = { background: "#161b26", border: "1px solid #2a3347", borderRadius: 16, overflow: "hidden", marginBottom: 20 } as const;
const line = { display: "flex", alignItems: "center", gap: 12, padding: "14px 20px", borderTop: "1px solid #1e2535", fontSize: 13 } as const;

export default function AdminsTab({ notify }: { notify: (msg: string, type?: "ok" | "err") => void }) {
  const [data, setData] = useState<Data | null>(null);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/admins").catch(() => null);
    const d = await res?.json().catch(() => null);
    if (res?.ok) setData(d); else notify(d?.error ?? "Liste indisponible.", "err");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { load(); }, [load]);

  const send = async (body: Record<string, string>, question: string) => {
    if (!window.confirm(question)) return;
    setBusy(true);
    const res = await fetch("/api/admin/admins", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    const d = await res?.json().catch(() => null);
    setBusy(false);
    if (res?.ok) { notify(d.message); setEmail(""); load(); } else notify(d?.error ?? "Pas de réponse du serveur.", "err");
  };

  if (!data) return <div style={{ padding: 40, textAlign: "center", color: "#8b95a8" }}>Chargement…</div>;
  const mail = { flex: 1, minWidth: 0, overflowWrap: "anywhere" } as const;

  return (
    <div>
      <h1 style={{ fontSize: 20, fontWeight: 700, margin: "0 0 20px" }}>Administrateurs</h1>

      <div style={card}>
        <div style={{ padding: "14px 20px" }}>
          <h2 style={{ fontSize: 14, fontWeight: 600, margin: 0 }}>Propriétaires</h2>
          <p style={{ fontSize: 12, color: "#8b95a8", margin: "4px 0 0" }}>Accès complet, réglé dans Vercel (ADMIN_EMAILS). Ne peuvent pas être retirés ici.</p>
        </div>
        {data.owners.map((o) => (
          <div key={o} style={line}><ShieldCheck size={15} color="#f5a623" /><span style={mail}>{o}{o === data.me.toLowerCase() ? " (vous)" : ""}</span></div>
        ))}
      </div>

      <div style={card}>
        <div style={{ padding: "14px 20px" }}>
          <h2 style={{ fontSize: 14, fontWeight: 600, margin: 0 }}>Administrateurs</h2>
          <p style={{ fontSize: 12, color: "#8b95a8", margin: "4px 0 0" }}>Voient et gèrent les utilisateurs, mais ne peuvent ni ajouter ni retirer un administrateur.</p>
        </div>
        {data.admins.length === 0 && <div style={{ ...line, color: "#8b95a8" }}>Aucun administrateur en plus des propriétaires.</div>}
        {data.admins.map((a) => (
          <div key={a.id} style={line}>
            <Shield size={15} color="#a78bfa" />
            <span style={mail}>{a.email}{a.full_name ? <span style={{ color: "#8b95a8" }}> · {a.full_name}</span> : null}</span>
            {data.can_edit && (
              <button disabled={busy} onClick={() => send({ action: "remove", userId: a.id }, `Retirer l'accès administrateur de ${a.email} ?\n\nSon compte MyChainScore est conservé.`)}
                style={{ display: "flex", alignItems: "center", gap: 5, background: "rgba(239,68,68,.08)", border: "1px solid rgba(239,68,68,.25)", borderRadius: 8, color: "#ef4444", padding: "6px 10px", fontSize: 12, cursor: "pointer", fontFamily: "inherit" }}>
                <Trash2 size={12} /> Retirer
              </button>
            )}
          </div>
        ))}
        {data.can_edit && (
          <form style={{ ...line, flexWrap: "wrap" }} onSubmit={(e) => { e.preventDefault(); send({ action: "add", email }, `Donner l'accès administrateur à ${email.trim()} ?\n\nCette personne verra tous les utilisateurs et pourra agir sur leurs comptes.`); }}>
            <input type="email" required aria-label="Adresse e-mail du nouvel administrateur" placeholder="Adresse e-mail d'un compte existant" value={email} onChange={(e) => setEmail(e.target.value)}
              style={{ flex: "1 1 220px", minWidth: 0, background: "#1e2535", border: "1px solid #2a3347", borderRadius: 10, color: "#e8ecf2", padding: "9px 12px", fontSize: 13, outline: "none", fontFamily: "inherit" }} />
            <button type="submit" disabled={busy || !email.trim()} style={{ display: "flex", alignItems: "center", gap: 6, background: "#f5a623", border: "none", borderRadius: 10, color: "#0f1117", padding: "9px 14px", fontSize: 13, fontWeight: 600, cursor: "pointer", opacity: busy || !email.trim() ? 0.5 : 1, fontFamily: "inherit" }}>
              <UserPlus size={14} /> Ajouter
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
