import { dbPromise } from "@/database/db";

export async function updateDb(obj: any, currentISO: any, isEmail: boolean) {
    const db = await dbPromise;

    try {
        if (isEmail) {
        await db.run('update sender_stats set status = ?, score = ?, last_sent = ?, last_used = ?, last_bounced = ?, last_failed = ?, last_complaint = ? where sender = ?', [obj.status, obj.score, 0, currentISO, 0, 0, 0, obj.sender]);
        } else {
            await db.run('update sending_domains set status = ?, score = ?, last_used = ?, last_sent = ?, last_bounced = ?, last_complaint = ?, last_failed = ? where domain_name = ?', [obj.status, obj.score, currentISO, 0, 0, 0, 0, obj.domain_name]);
        }
    } catch(error) {
        console.error("Got an error while updating the DB: ", error);
        throw error;
    }
}