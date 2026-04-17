import { getDomain } from "./getDomain";
import { dbPromise } from "@/database/db";
import { pickWeighted } from "./pickWeighted";

const suspended_period = 2 * 24 * 60 * 60 * 1000; // 2 days in milliseconds
const state_check_period = 10 * 60 * 1000; // 10 minutes in milliseconds
const velocity_check_period = 2 * 60 * 1000; // 2 minutes in milliseconds
const state_check_emails = 25; // check state after every 25 emails sent
const velocity_check_emails = 10; // check velocity after every 10 emails sent

const stateMultiplier = {
  "healthy": 1.0,
  "stale": 0.8,
  "throttled": 0.3,
  "suspended": 0.05,
  "burned": 0
}

const stateOrder = ["healthy", "stale", "throttled", "suspended", "burned"] as const;

function worseOf(current: typeof stateOrder[number], next: typeof stateOrder[number]) {
  return stateOrder.indexOf(next) > stateOrder.indexOf(current) ? next : current;
}

function resetEmailStats(emailObj: any, currentISO: string) {
    emailObj.last_used = currentISO;
    emailObj.last_sent = 0;
    emailObj.last_bounced = 0;
    emailObj.last_failed = 0;
    emailObj.last_complaint = 0;
}

export async function getEmail() {
    const db = await dbPromise;
    const domain = await getDomain();

    if (!domain) {
        console.error("No domain available to send email!");
        return null;
    }

    const pool = [];
    const emails = await db.all('select * from sender_stats where domain = ? and status != ?', [domain.domain, 'burned']);

    for (const emailObj of emails) {
        const email = emailObj.sender;
        const currentISO = new Date().toISOString().replace('T', ' ').substring(0, 19);
        const currentTime = new Date().getTime();
        const lastUsedTime = new Date(emailObj.last_used).getTime();
        const diff = currentTime - lastUsedTime;
        const complaintRate = (emailObj.last_complaint/emailObj.last_sent) || 0;
        const bounceRate = (emailObj.last_bounced/emailObj.last_sent) || 0;
        const failureRate = (emailObj.last_failed/emailObj.last_sent) || 0;
        const prevStatus = emailObj.status;
        let statusChanged = false;
        
        if (emailObj.status === "suspended" && diff >= suspended_period && emailObj.score >= 250) {
            statusChanged = true;
            emailObj.status = "throttled";
        }

        if (emailObj.score < 250 && (diff >= state_check_period || emailObj.last_sent >= state_check_emails)) {
            emailObj.status = "burned";
            statusChanged = true;
        }

        if (statusChanged && emailObj.status != prevStatus) {
            await db.run('update sender_stats set status = ?, last_sent = ?, last_used = ?, last_bounced = ?, last_failed = ?, last_complaint = ? where sender = ?', [emailObj.status, 0, currentISO, 0, 0, 0, email]);
            resetEmailStats(emailObj, currentISO);

            if (emailObj.status === "burned" || emailObj.status === "suspended") {
                continue;
            }
        }

        if (diff >= velocity_check_period && emailObj.last_sent >= velocity_check_emails) {
            if (complaintRate >= 0.01 || bounceRate >= 0.1 || failureRate >= 0.5) {
                await db.run('update sender_stats set status = ?, last_sent = ?, last_used = ?, last_bounced = ?, last_failed = ?, last_complaint = ? where sender = ?', ["burned", 0, currentISO, 0, 0, 0, email]);
                emailObj.status = "burned";
                resetEmailStats(emailObj, currentISO);
                continue;
            } else if (complaintRate >= 0.003 || bounceRate >= 0.03 || failureRate >= 0.2) {
                emailObj.status = worseOf(emailObj.status, "suspended");
                await db.run('update sender_stats set status = ?, last_sent = ?, last_used = ?, last_bounced = ?, last_failed = ?, last_complaint = ? where sender = ?', [emailObj.status, 0, currentISO, 0, 0, 0, email]);
                resetEmailStats(emailObj, currentISO);
                continue;
            } else if (complaintRate >= 0.001 || bounceRate >= 0.01 || failureRate >= 0.1) {
                emailObj.status = worseOf(emailObj.status, "throttled");
                await db.run('update sender_stats set status = ?, last_sent = ?, last_used = ?, last_bounced = ?, last_failed = ?, last_complaint = ? where sender = ?', [emailObj.status, 0, currentISO, 0, 0, 0, email]);
                resetEmailStats(emailObj, currentISO);
            } else if (complaintRate >= 0.0005 || bounceRate >= 0.005 || failureRate >= 0.05) {
                emailObj.status = worseOf(emailObj.status, "stale");
                await db.run('update sender_stats set status = ?, last_sent = ?, last_used = ?, last_bounced = ?, last_failed = ?, last_complaint = ? where sender = ?', [emailObj.status, 0, currentISO, 0, 0, 0, email]);
                resetEmailStats(emailObj, currentISO);
            }
        }

        if (emailObj.current_count >= emailObj.daily_limit || emailObj.status === "suspended" || emailObj.status === "burned") {
            continue;
        }

        const emailWeight = ((emailObj.score/1000) ** 2) * stateMultiplier[emailObj.status as keyof typeof stateMultiplier];
        
        pool.push({
            email: email,
            score: emailObj.score,
            weight: emailWeight
        });
        // console.log(email);
    }
    const chosenEmail = await pickWeighted(pool);

    if (!chosenEmail) {
        console.error("No email available to send email!");
        return null;
    }
    console.log(chosenEmail);

    return chosenEmail;
}