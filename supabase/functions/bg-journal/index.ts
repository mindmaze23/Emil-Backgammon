import {makeHandler} from './handler.mjs';
// The gateway JWT check is disabled because this endpoint authenticates its own
// per-device upload credential. The service key stays in the Edge runtime.
Deno.serve(makeHandler({url:Deno.env.get('SUPABASE_URL')!,key:Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!}));
