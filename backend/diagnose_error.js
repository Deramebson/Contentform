const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

async function checkLastError() {
  const { data, error } = await supabase
    .from('content_jobs')
    .select('*')
    .order('updated_at', { ascending: false })
    .limit(1);

  if (error) {
    console.error('Error:', error);
    return;
  }

  console.log('--- ERROR DIAGNOSTICS ---');
  console.log(JSON.stringify(data[0], null, 2));
}

checkLastError();
