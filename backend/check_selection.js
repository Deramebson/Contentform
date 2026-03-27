const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

async function checkAllSelections() {
  console.log('Listing all selections:');
  const { data: selections, error } = await supabase
    .from('selected_draft')
    .select('*');

  if (error) {
    console.error('Error:', error.message);
  } else {
    console.log('Selections:', JSON.stringify(selections, null, 2));
  }
}

checkAllSelections();
