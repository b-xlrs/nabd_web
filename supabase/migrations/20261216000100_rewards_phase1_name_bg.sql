-- v195 rewards phase 1 (applied live 2026-12-16): name colors, profile backgrounds, level in rewards_for_users
alter table public.user_cosmetics add column if not exists name_color text;
alter table public.user_cosmetics add column if not exists bg text;
alter table public.reward_catalog drop constraint if exists reward_catalog_kind_check;
alter table public.reward_catalog add constraint reward_catalog_kind_check check (kind in ('title','bubble','frame','code','name','bg'));
insert into public.reward_catalog(id,kind,name,descr,min_level,sort,track) values
('n_gold','name','اسم ذهبي','لون اسم ذهبي يظهر بالدردشة ولوحة الشرف',4,101,'free'),
('n_violet','name','اسم بنفسجي','لون اسم بنفسجي مميز',9,102,'free'),
('n_galaxy','name','اسم المجرّة','تدرّج مجرّة متوهج لاسمك',15,103,'free'),
('n_legend','name','اسم الأسطورة','تدرّج ذهبي أسطوري لاسمك',22,104,'free'),
('bg_emerald','bg','خلفية زمردية','خلفية ملف شخصي زمردية',5,105,'free'),
('bg_sunset','bg','خلفية الغروب','خلفية ملف شخصي بألوان الغروب',12,106,'free'),
('bg_royal','bg','خلفية ملكية','خلفية ملف شخصي ملكية داكنة',18,107,'pro'),
('bg_legend','bg','خلفية الأسطورة','خلفية ملف شخصي أسطورية ذهبية',25,108,'free')
on conflict (id) do nothing;
