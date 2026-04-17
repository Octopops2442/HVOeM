import { dbPromise } from "./db";

export async function initDb() {
    const db = await dbPromise;

    /*
        Different statuses: healthy, stale, throttled, suspended, burned
    */
    
    await db.exec(`
        CREATE TABLE IF NOT EXISTS sender_stats (
            sender TEXT PRIMARY KEY,
            score INTEGER DEFAULT 1000,
            domain TEXT,
            sent INTEGER DEFAULT 0,
            failed INTEGER DEFAULT 0,
            bounced INTEGER DEFAULT 0,
            complaints INTEGER DEFAULT 0,
            last_sent INTEGER DEFAULT 0,
            last_bounced INTEGER DEFAULT 0,
            last_complaint INTEGER DEFAULT 0,
            last_failed INTEGER DEFAULT 0,
            daily_limit INTEGER DEFAULT 100,
            current_count INTEGER DEFAULT 0,
            cooldown DATETIME DEFAULT CURRENT_TIMESTAMP,
            createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
            last_used DATETIME DEFAULT CURRENT_TIMESTAMP,
            status VARCHAR(20) DEFAULT 'healthy'
        );
    `);

    /*
        Different statuses: active, warming, decreased, cooling, burned
    */
    
    await db.exec(`
        CREATE TABLE IF NOT EXISTS sending_domains (
            domain_name VARCHAR(255) NOT NULL PRIMARY KEY,
            dkim_private_key TEXT DEFAULT NULL,
            daily_limit INTEGER DEFAULT 1000,
            current_count INTEGER DEFAULT 0,
            score INTEGER DEFAULT 1000,
            sent INTEGER DEFAULT 0,
            failed INTEGER DEFAULT 0,
            bounced INTEGER DEFAULT 0,
            complaints INTEGER DEFAULT 0,
            last_sent INTEGER DEFAULT 0,
            last_bounced INTEGER DEFAULT 0,
            last_complaint INTEGER DEFAULT 0,
            last_failed INTEGER DEFAULT 0,
            last_used TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            status VARCHAR(20) DEFAULT 'active'
        );    
    `)

    /*
        Processed Jobs
    */

    await db.exec(`
        CREATE TABLE IF NOT EXISTS processed_jobs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            campaign_id TEXT,
            send_id TEXT,
            receiver_email TEXT,
            sender_email TEXT,
            outcome TEXT
        );
    `)
};