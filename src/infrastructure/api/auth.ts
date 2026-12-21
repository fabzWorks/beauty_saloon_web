import {apiRequest} from './client';
import {supabase} from '@/infrastructure/supabase/client';

type AuthResult = {session: {access_token: string; refresh_token: string} | null};

async function acceptSession(result: AuthResult) {
  if (!result.session) return;
  const {error} = await supabase.auth.setSession(result.session);
  if (error) throw error;
}

export async function signInWithApi(email: string, password: string) {
  const result = await apiRequest<AuthResult>('/api/auth/sign-in', {method: 'POST', body: JSON.stringify({email, password})});
  await acceptSession(result);
}

export async function signUpWithApi(input: {email: string; password: string; name?: string; fullName?: string; phone?: string; accountType?: string; redirectTo?: string}) {
  const result = await apiRequest<AuthResult>('/api/auth/sign-up', {method: 'POST', body: JSON.stringify(input)});
  await acceptSession(result);
}
