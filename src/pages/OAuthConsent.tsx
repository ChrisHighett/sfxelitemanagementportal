import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";

// The Supabase JS client's `auth.oauth` namespace is beta; type it locally so
// we don't depend on generated types.
type OAuthApi = {
  getAuthorizationDetails: (id: string) => Promise<{ data: any; error: { message: string } | null }>;
  approveAuthorization: (id: string) => Promise<{ data: any; error: { message: string } | null }>;
  denyAuthorization: (id: string) => Promise<{ data: any; error: { message: string } | null }>;
};

function oauth(): OAuthApi {
  return (supabase.auth as any).oauth as OAuthApi;
}

export default function OAuthConsent() {
  const [params] = useSearchParams();
  const authorizationId = params.get("authorization_id") ?? "";
  const [details, setDetails] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!authorizationId) {
        setError("Missing authorization_id");
        return;
      }
      const { data: sess } = await supabase.auth.getSession();
      if (!sess.session) {
        const next = window.location.pathname + window.location.search;
        window.location.href = "/login?next=" + encodeURIComponent(next);
        return;
      }
      const { data, error } = await oauth().getAuthorizationDetails(authorizationId);
      if (!active) return;
      if (error) {
        setError(error.message);
        return;
      }
      const immediate = data?.redirect_url ?? data?.redirect_to;
      if (immediate && !data?.client) {
        window.location.href = immediate;
        return;
      }
      setDetails(data);
    })();
    return () => {
      active = false;
    };
  }, [authorizationId]);

  async function decide(approve: boolean) {
    setBusy(true);
    const api = oauth();
    const { data, error } = approve
      ? await api.approveAuthorization(authorizationId)
      : await api.denyAuthorization(authorizationId);
    if (error) {
      setBusy(false);
      setError(error.message);
      return;
    }
    const target = data?.redirect_url ?? data?.redirect_to;
    if (!target) {
      setBusy(false);
      setError("No redirect returned by the authorization server.");
      return;
    }
    window.location.href = target;
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "#0B1019",
        color: "#fff",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
        fontFamily: "Geist, system-ui, sans-serif",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 460,
          background: "#101820",
          border: "1px solid #27313F",
          borderRadius: 16,
          padding: 32,
        }}
      >
        <div
          style={{
            fontSize: 11,
            letterSpacing: 2.5,
            textTransform: "uppercase",
            color: "#C9A35B",
            fontWeight: 600,
            marginBottom: 10,
          }}
        >
          Agent integration
        </div>

        {error && (
          <>
            <h1 style={{ fontFamily: "Fraunces, serif", fontSize: 24, margin: "0 0 12px" }}>
              Could not load this authorization request
            </h1>
            <p style={{ color: "#8A93A0", fontSize: 14, lineHeight: 1.5 }}>{error}</p>
          </>
        )}

        {!error && !details && (
          <p style={{ color: "#8A93A0", fontSize: 14 }}>Loading…</p>
        )}

        {!error && details && (
          <>
            <h1 style={{ fontFamily: "Fraunces, serif", fontSize: 26, margin: "0 0 8px", lineHeight: 1.15 }}>
              Connect {details.client?.name ?? "this app"} to Eleva
            </h1>
            <p style={{ color: "#8A93A0", fontSize: 14, lineHeight: 1.55, marginBottom: 28 }}>
              This will let {details.client?.name ?? "the connecting app"} read your Eleva
              data — athletes, tasks and reviews — using your permissions. You can revoke
              access at any time.
            </p>
            <div style={{ display: "flex", gap: 12 }}>
              <button
                type="button"
                disabled={busy}
                onClick={() => decide(true)}
                style={{
                  flex: 1,
                  background: "#C9A35B",
                  color: "#0B1019",
                  border: "none",
                  borderRadius: 11,
                  padding: "13px 16px",
                  fontSize: 15,
                  fontWeight: 600,
                  cursor: busy ? "not-allowed" : "pointer",
                  opacity: busy ? 0.6 : 1,
                }}
              >
                Approve
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => decide(false)}
                style={{
                  flex: 1,
                  background: "transparent",
                  color: "#fff",
                  border: "1px solid #27313F",
                  borderRadius: 11,
                  padding: "13px 16px",
                  fontSize: 15,
                  fontWeight: 500,
                  cursor: busy ? "not-allowed" : "pointer",
                  opacity: busy ? 0.6 : 1,
                }}
              >
                Deny
              </button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
