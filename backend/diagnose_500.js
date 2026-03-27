const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

async function checkLastError() {
  const { data } = await supabase
    .from('content_jobs')
    .select('id, error_message')
    .order('updated_at', { ascending: false })
    .limit(1)
    .single();

  if (data) {
    console.log('ID:', data.id);
    console.log('FULL ERROR MESSAGE:', data.error_message);
  }
}

checkLastError();
