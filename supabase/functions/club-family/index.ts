import {makeHandler} from './handler.mjs';
// Custom PIN and opaque session authentication; the PIN is stored only in DB.
Deno.serve(makeHandler({url:Deno.env.get('SUPABASE_URL')!,key:Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!}));
