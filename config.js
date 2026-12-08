const SUPABASE_URL = "https://oxvrgzwurgrsmrwwpuxm.supabase.co";
const SUPABASE_KEY = "sb_publishable_uOcKGND3YRbwlwBH8LPiAw_ESazY4KA";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);
window.supabaseClient = supabaseClient;
