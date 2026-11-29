
import { createClient } from "@supabase/supabase-js";

// Read environment variables
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;

const supabasePublishableKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

// Check configuration
if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error("Supabase environment variables are missing!");
}

// Initialize Supabase client
export const supabase = createClient(
  supabaseUrl,
  supabasePublishableKey
);
