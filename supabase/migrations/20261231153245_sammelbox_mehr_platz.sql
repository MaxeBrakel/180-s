-- Mehr Platz für gespendete Aufnahmen: gesamt 2 GB, je Spieler 1 GB, je Tag 400 MB. Sonst unverändert.
do $m$
declare f text := pg_get_functiondef('public.sammel_ein'::regproc); n text;
begin
  if (length(f)-length(replace(f,'s+g>380000000','')))/length('s+g>380000000') <> 2 or position('h+g>150000000' in f)=0 then raise exception 'Funktion sieht anders aus als erwartet'; end if;
  n := regexp_replace(f,'s\+g>380000000','s+g>2000000000');          -- erste Stelle: gesamt
  n := replace(n,'s+g>380000000','s+g>1000000000');                   -- zweite Stelle: je Spieler
  n := replace(n,'h+g>150000000','h+g>400000000');
  execute n;
end $m$;
