import 'dotenv/config';
import app from './app.js';
import { pool } from './config/db.js';

const port = process.env.PORT || 5000;
app.listen(port, () => console.log(`Sweety server listening on http://localhost:${port}`));
process.on('SIGTERM', async () => { await pool.end(); process.exit(0); });
