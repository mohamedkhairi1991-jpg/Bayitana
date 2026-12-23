-- المذكرة الشخصية (col='note'): يشوفها ويعدلها صاحبها بس. updated_by يثبته الزناد touch_record على auth.uid()
alter policy records_select on public.records using (public.is_member(household_id) and (col <> 'note' or updated_by = (select auth.uid())));
alter policy records_insert on public.records with check (public.is_member(household_id) and (col <> 'note' or updated_by = (select auth.uid())));
alter policy records_update on public.records using (public.is_member(household_id) and (col <> 'note' or updated_by = (select auth.uid()))) with check (public.is_member(household_id) and (col <> 'note' or updated_by = (select auth.uid())));
