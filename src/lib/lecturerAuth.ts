import { createClient } from '@supabase/supabase-js';
import { BACKEND_ENABLED, SUPABASE_URL, SUPABASE_ANON_KEY } from './supabase';

// Lecturers log in with a short "username" rather than a real email —
// Supabase's auth system still wants something email-shaped internally,
// so a username with no "@" gets a fixed, non-deliverable domain
// appended. Nothing is ever sent to these addresses (email confirmation
// must be turned off in Supabase for this to work — see the README).
const USERNAME_DOMAIN = '@wildwatch.local';

export function usernameToEmail(username: string): string {
  const trimmed = username.trim().toLowerCase().replace(/\s+/g, '');
  return trimmed.includes('@') ? trimmed : `${trimmed}${USERNAME_DOMAIN}`;
}

const PASSWORD_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';

export function generatePassword(length = 10): string {
  let pw = '';
  for (let i = 0; i < length; i++) pw += PASSWORD_ALPHABET[Math.floor(Math.random() * PASSWORD_ALPHABET.length)];
  return pw;
}

// Creates a brand new lecturer account without disturbing whoever is
// currently signed in. supabase-js keeps exactly one session per
// client instance, so calling signUp() on the app's shared `supabase`
// client would silently swap the browser over to the new account.
// This spins up a throwaway client — its session is never persisted
// to localStorage and never touches the rest of the app — purely to
// perform the sign-up and the role upgrade, then lets it be discarded.
export async function createLecturerAccount(
  username: string,
  password: string,
  displayName: string,
): Promise<{ username: string; email: string }> {
  if (!BACKEND_ENABLED) throw new Error('Connect a Supabase backend to create lecturer accounts.');
  const email = usernameToEmail(username);
  const temp = createClient(SUPABASE_URL as string, SUPABASE_ANON_KEY as string, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await temp.auth.signUp({
    email,
    password,
    options: { data: { display_name: displayName.trim() || username.trim() } },
  });
  if (error || !data.user) {
    throw error ?? new Error('Could not create that account.');
  }
  const { error: rpcError } = await temp.rpc('become_lecturer');
  if (rpcError) throw rpcError;

  return { username: username.trim(), email };
}
