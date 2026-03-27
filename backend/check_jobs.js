const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

async function checkJobs() {
  const { data, error } = await supabase
    .from('content_jobs')
    .select('id, status, error_message, created_at')
    .order('created_at', { ascending: false })
    .limit(5);

  if (error) {
    console.error('Error fetching jobs:', error);
    return;
  }

  console.log('Recent Jobs:');
  console.log(JSON.stringify(data, null, 2));
}

checkJobs();
