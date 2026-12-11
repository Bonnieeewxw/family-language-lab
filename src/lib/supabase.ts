
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://dwwurfzzkswesvrvglfb.supabase.co'

const supabasePublishableKey =
  'sb_publishable_Ck6FnOIKMZlADcdC1dcUjQ_Qh2ajHE-'

export const supabase = createClient(
  supabaseUrl,
  supabasePublishableKey,
)
