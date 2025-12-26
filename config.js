

const SUPABASE_CONFIG = {
    
    url: 'https://kgezsedqvjusqhnygguw.supabase.co',
    anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtnZXpzZWRxdmp1c3FobnlnZ3V3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjUzNjI5OTgsImV4cCI6MjA4MDkzODk5OH0.gFnR2vsVcjzt3VYTHNU3EX1tt7kZ_OHySv8B6JAQCEE',
    bucketName: 'documents'
};




const USE_DEMO_MODE = false; 


if (typeof module !== 'undefined' && module.exports) {
    module.exports = { SUPABASE_CONFIG, USE_DEMO_MODE };
}
