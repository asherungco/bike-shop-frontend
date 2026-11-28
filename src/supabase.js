import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://hziegqlcmxcdclwlbjez.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
  "sb_publishable_pvMREW-FiO0beTuYiYKagA_85V30W76";

export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);