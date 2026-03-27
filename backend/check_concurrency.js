const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

async function checkConcurrency() {
  const { count, error } = await supabase
    .from('content_jobs')
    .select('*', { count: 'exact', head: true })
    .eq('status', 'generating_drafts');

  if (error) {
    console.error('Error:', error.message);
    return;
  }

  console.log('--- CONCURRENCY STATUS ---');
  console.log('Jobs in "generating_drafts":', count);
  
  if (count > 0) {
      const { data: stuckJobs } = await supabase
        .from('content_jobs')
        .select('id, updated_at')
        .eq('status', 'generating_drafts')
        .order('updated_at', { ascending: true });
      
      console.log('Stuck Jobs List:');
      console.table(stuckJobs);
  }
}

checkConcurrency();
