const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

async function checkLastError() {
  const { data, error } = await supabase
    .from('content_jobs')
    .select('id, status, error_message')
    .order('created_at', { ascending: false })
    .limit(1);

  if (error) {
    console.error('Error fetching jobs:', error);
    return;
  }

  if (data && data.length > 0) {
    console.log('--- LAST JOB ERROR ---');
    console.log('ID:', data[0].id);
    console.log('Status:', data[0].status);
    console.log('Error:', data[0].error_message);
  } else {
    console.log('No jobs found.');
  }
}

checkLastError();
