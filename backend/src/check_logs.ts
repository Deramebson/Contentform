import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY!;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function checkLogs() {
  console.log('--- Fetching last 10 logs ---');
  const { data, error } = await supabase
    .from('logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(10);

  if (error) {
    console.error('Error fetching logs:', error);
    return;
  }

  data.forEach(log => {
    console.log(`[${log.created_at}] [${log.status}] [${log.step}] ${log.message}`);
    if (log.metadata) console.log('Metadata:', JSON.stringify(log.metadata, null, 2));
    console.log('---');
  });
}

checkLogs();
