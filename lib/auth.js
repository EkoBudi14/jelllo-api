import { createHash, randomBytes } from "node:crypto";
import { supabase } from "./supabase.js";

export const ACCESS_TTL_SEC = 60 * 60; // access token: 1 jam
export const REFRESH_TTL_SEC = 60 * 60 * 24 * 30; // refresh token: 30 hari

const newToken = () => randomBytes(32).toString("hex");

// Refresh token disimpan di DB dalam bentuk hash, bukan aslinya.
export const hashToken = (token) => createHash("sha256").update(token).digest("hex");

// Bikin pasangan token baru dan simpan ke DB. Token lama langsung gak berlaku.
// Kalau oldRefreshHash diisi, update cuma jalan kalau hash itu masih sama
// (refresh token cuma bisa dipakai sekali, aman dari request barengan).
export async function issueTokens(userId, oldRefreshHash) {
  const token = newToken();
  const refreshToken = newToken();
  const now = Date.now();

  let query = supabase
    .from("users")
    .update({
      token,
      token_expires_at: new Date(now + ACCESS_TTL_SEC * 1000).toISOString(),
      refresh_token_hash: hashToken(refreshToken),
      refresh_expires_at: new Date(now + REFRESH_TTL_SEC * 1000).toISOString(),
    })
    .eq("id", userId);
  if (oldRefreshHash) query = query.eq("refresh_token_hash", oldRefreshHash);

  const { data, error } = await query.select("id");
  if (error) return { error };
  if (!data.length) return { tokens: null };

  return {
    tokens: { token, refresh_token: refreshToken, expires_in: ACCESS_TTL_SEC },
  };
}
