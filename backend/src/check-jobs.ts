import { createClient } from '@supabase/supabase-js';
import 'dotenv/config';

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_KEY!
);

async function checkJobs() {
  const { data, error } = await supabase
    .from('content_jobs')
    .select('status');
  
  if (error) {
    console.error(error);
    return;
  }

  const counts = data.reduce((acc: any, job: any) => {
    acc[job.status] = (acc[job.status] || 0) + 1;
    return acc;
  }, {});

  console.log('--- Current Job Status Counts ---');
  console.log(JSON.stringify(counts, null, 2));
}

checkJobs();
