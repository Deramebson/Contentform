const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

async function inspectConstraint() {
  const { data, error } = await supabase.rpc('get_check_constraint_definition', { table_name: 'content_jobs', constraint_name: 'content_jobs_status_check' });
  
  // If RPC is not available, we can try querying information_schema
  if (error) {
    console.log('RPC failed, trying information_schema...');
    const { data: info, error: infoError } = await supabase
      .from('pg_constraint')
      .select('consrc')
      .eq('conname', 'content_jobs_status_check');
      
    if (infoError) {
        // Fallback for rest api: use a raw query if possible, but we might not have it.
        // Let's try to just insert 'pending' and see if it works, or use a known working one.
        console.log('Could not fetch constraint directly via REST API.');
    } else {
        console.log('Constraint definition:', info[0]?.consrc);
    }
  } else {
    console.log('Constraint definition:', data);
  }
}

// Alternatively, let's just try to update a job to 'drafts_generated' and 'drafts_ready' to see which fails
async function testStatuses() {
  const testId = '21a84d67-9ccc-41bd-8e3b-d6e4bcf1d30b'; // From user's error
  
  console.log('Testing "drafts_generated"...');
  const res1 = await supabase.from('content_jobs').update({ status: 'drafts_generated' }).eq('id', testId);
  console.log('Result for "drafts_generated":', res1.error ? res1.error.message : 'Success');

  console.log('Testing "drafts_ready"...');
  const res2 = await supabase.from('content_jobs').update({ status: 'drafts_ready' }).eq('id', testId);
  console.log('Result for "drafts_ready":', res2.error ? res2.error.message : 'Success');
}

testStatuses();
