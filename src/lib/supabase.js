import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const chave = import.meta.env.VITE_SUPABASE_KEY;

// Esta chave é a pública (publishable/anon). Quem protege os dados é o RLS do banco.
// A chave secreta (secret/service_role) nunca pode vir para o site.
export const supabase = url && chave ? createClient(url, chave) : null;
