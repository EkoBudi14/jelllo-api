import { supabase } from "../lib/supabase.js";
import { hashToken, issueTokens } from "../lib/auth.js";
import { readForm, reply, serverError } from "../lib/http.js";

const invalid = () => reply(401, "Refresh token tidak valid atau kedaluwarsa");

// POST /bcompose/refresh.php
// Body (form-data / x-www-form-urlencoded): refresh_token
// Balikin token + refresh_token baru. Refresh token lama langsung mati.
export async function POST(request) {
  const form = await readForm(request);
  if (!form) return reply(400, "Body harus form-data atau x-www-form-urlencoded");

  const refreshToken = form.get("refresh_token")?.toString().trim();
  if (!refreshToken) return reply(400, "refresh_token wajib diisi");

  const hash = hashToken(refreshToken);
  const { data: user, error } = await supabase
    .from("users")
    .select("id")
    .eq("refresh_token_hash", hash)
    .gt("refresh_expires_at", new Date().toISOString())
    .maybeSingle();

  if (error) return serverError(error);
  if (!user) return invalid();

  const { tokens, error: issueError } = await issueTokens(user.id, hash);
  if (issueError) return serverError(issueError);
  if (!tokens) return invalid(); // keduluan request refresh lain

  return reply(200, "Refresh Success", tokens);
}
