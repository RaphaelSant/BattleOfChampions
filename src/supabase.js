import { createClient } from "@supabase/supabase-js";

// Variáveis definidas no arquivo .env (veja o README)
const supabaseUrl = process.env.REACT_APP_SUPABASE_URL;
const supabaseKey = process.env.REACT_APP_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.error("Defina REACT_APP_SUPABASE_URL e REACT_APP_SUPABASE_PUBLISHABLE_KEY no arquivo .env");
}

export const supabase = createClient(supabaseUrl, supabaseKey);
