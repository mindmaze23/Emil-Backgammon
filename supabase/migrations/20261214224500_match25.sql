-- Extend the existing validator in place, preserving its other checks and grants.
do $change$
declare src text := pg_get_functiondef('public.bg_ingest_game(jsonb,text)'::regprocedure);
begin
 if position('not between 1 and 10' in src)=0 or position('''abandon'',''level''' in src)=0
 then raise exception 'Unexpected journal validator'; end if;
 execute replace(replace(src,'not between 1 and 10','not between 1 and 11'),
   '''abandon'',''level''','''abandon'',''level'',''cube'',''match''');
end;
$change$;
