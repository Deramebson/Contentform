const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

async function checkRecentLogs() {
  const { data: job } = await supabase
    .from('content_jobs')
    .select('id, status, error_message')
    .order('updated_at', { ascending: false })
    .limit(1)
    .single();

  if (job) {
    console.log('Latest Job:', JSON.stringify(job, null, 2));
    
    console.log('\nRecent Logs for this Job:');
    const { data: logs } = await supabase
      .from('logs')
      .select('*')
      .eq('job_id', job.id)
      .order('created_at', { ascending: false });
    
    console.table(logs);
  }
}

checkRecentLogs();
