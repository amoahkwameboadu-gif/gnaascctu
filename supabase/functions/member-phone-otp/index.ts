import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

function secretKey() {
  const legacy = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (legacy) return legacy;
  const keys = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (keys) {
    const parsed = JSON.parse(keys);
    if (parsed.default) return parsed.default as string;
  }
  throw new Error("Supabase server secret is not configured.");
}
function randomHex(bytes: number) {
  const value = new Uint8Array(bytes);
  crypto.getRandomValues(value);
  return Array.from(value, (part) => part.toString(16).padStart(2, "0")).join("");
}
function makeCode() {
  const value = new Uint32Array(1);
  crypto.getRandomValues(value);
  return String(value[0] % 1_000_000).padStart(6, "0");
}
async function digest(salt: string, code: string) {
  const data = new TextEncoder().encode(salt + ":" + code);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash), (part) => part.toString(16).padStart(2, "0")).join("");
}
function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return result === 0;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "Method not allowed." }, 405);

  try {
    const url = Deno.env.get("SUPABASE_URL");
    if (!url) throw new Error("Supabase URL is not configured.");
    const admin = createClient(url, secretKey(), { auth: { persistSession: false, autoRefreshToken: false } });
    const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
    if (!token) return reply({ error: "Please sign in first." }, 401);
    const { data: authData, error: authError } = await admin.auth.getUser(token);
    if (authError || !authData.user) return reply({ error: "Your session is invalid. Sign in again." }, 401);
    const user = authData.user;
    const body = await req.json().catch(() => ({}));
    const action = body.action;

    if (action === "generate_code") {
      const { data: role } = await admin.from("staff_roles").select("role").eq("user_id", user.id).maybeSingle();
      if (!role) return reply({ error: "Only authorized chapter staff can generate verification codes." }, 403);
      const memberId = String(body.member_id || "");
      if (!/^[0-9a-f-]{36}$/i.test(memberId)) return reply({ error: "Invalid member reference." }, 400);
      const { data: profile, error: profileError } = await admin.from("member_profiles")
        .select("user_id, phone, status, phone_verified").eq("user_id", memberId).maybeSingle();
      if (profileError || !profile) return reply({ error: "Member profile was not found." }, 404);
      if (profile.status !== "approved") return reply({ error: "Approve the member profile before generating a code." }, 409);
      if (!profile.phone?.trim()) return reply({ error: "Add a phone number to this member's profile first." }, 409);
      if (profile.phone_verified) return reply({ error: "This member's phone number is already verified." }, 409);

      const { data: previous } = await admin.from("member_phone_otp")
        .select("created_at").eq("user_id", memberId).maybeSingle();
      if (previous && Date.now() - new Date(previous.created_at).getTime() < 60_000) {
        return reply({ error: "Please wait one minute before generating another code." }, 429);
      }
      const code = makeCode();
      const salt = randomHex(16);
      const codeHash = await digest(salt, code);
      const expiresAt = new Date(Date.now() + 5 * 60_000).toISOString();
      const { error: saveError } = await admin.from("member_phone_otp").upsert({
        user_id: memberId, code_hash: codeHash, salt, expires_at: expiresAt,
        attempts: 0, generated_by: user.id, consumed_at: null, created_at: new Date().toISOString(),
      }, { onConflict: "user_id" });
      if (saveError) throw saveError;
      return reply({ code, expires_at: expiresAt, phone: profile.phone, message: "Code generated. Share it privately with the member; it is shown only once." });
    }

    if (action === "verify_code") {
      const code = String(body.code || "").trim();
      if (!/^\d{6}$/.test(code)) return reply({ error: "Enter the six-digit code." }, 400);
      const { data: profile } = await admin.from("member_profiles")
        .select("user_id,status,phone_verified").eq("user_id", user.id).maybeSingle();
      if (!profile || profile.status !== "approved") return reply({ error: "Your membership must be approved before phone verification." }, 403);
      if (profile.phone_verified) return reply({ verified: true, message: "Your phone number is already verified." });
      const { data: challenge, error: challengeError } = await admin.from("member_phone_otp")
        .select("code_hash,salt,expires_at,attempts,consumed_at").eq("user_id", user.id).maybeSingle();
      if (challengeError) throw challengeError;
      if (!challenge || challenge.consumed_at) return reply({ error: "No active code was found. Ask an administrator to generate one." }, 404);
      if (new Date(challenge.expires_at).getTime() < Date.now()) return reply({ error: "This code has expired. Ask an administrator for a new one." }, 410);
      if (challenge.attempts >= 5) return reply({ error: "Too many incorrect attempts. Ask an administrator to generate a new code." }, 429);
      const matches = safeEqual(await digest(challenge.salt, code), challenge.code_hash);
      if (!matches) {
        await admin.from("member_phone_otp").update({ attempts: challenge.attempts + 1 }).eq("user_id", user.id);
        return reply({ error: "That code is incorrect. Check it and try again." }, 400);
      }
      const now = new Date().toISOString();
      const { data: consumed, error: consumeError } = await admin.from("member_phone_otp")
        .update({ consumed_at: now }).eq("user_id", user.id).is("consumed_at", null).select("user_id").maybeSingle();
      if (consumeError) throw consumeError;
      if (!consumed) return reply({ error: "This code has already been used. Ask an administrator for a new one." }, 409);
      const { error: updateError } = await admin.from("member_profiles")
        .update({ phone_verified: true }).eq("user_id", user.id).eq("status", "approved");
      if (updateError) throw updateError;
      return reply({ verified: true, message: "Phone number verified successfully." });
    }
    return reply({ error: "Unknown action." }, 400);
  } catch (error) {
    console.error("member-phone-otp error:", error instanceof Error ? error.message : "Unexpected error");
    return reply({ error: "The verification service could not complete the request. Please try again." }, 500);
  }
});
