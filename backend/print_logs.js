const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

async function printLogs() {
  const { data: job } = await supabase
    .from('content_jobs')
    .select('id, status, error_message')
    .order('updated_at', { ascending: false })
    .limit(1)
    .single();

  if (!job) return;

  console.log('--- LATEST JOB ---');
  console.log(JSON.stringify(job, null, 2));

  const { data: logs } = await supabase
    .from('logs')
    .select('*')
    .eq('job_id', job.id)
    .order('created_at', { ascending: false });

  console.log('\n--- AUDIT LOGS ---');
  logs.forEach(l => {
    console.log(`[${l.created_at}] [${l.step}] [${l.status}] ${l.message}`);
  });
}

printLogs();
