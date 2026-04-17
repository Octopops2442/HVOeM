import { dbPromise } from "@/database/db";
import { pickWeighted } from "./pickWeighted";

const cooling_period = 24 * 60 * 60 * 1000; // 24 hours in milliseconds
const state_check_period = 10 * 60 * 1000; // 10 minutes in milliseconds
const velocity_check_period = 2 * 60 * 1000; // 2 minutes in milliseconds
const state_check_emails = 25; // check state after every 25 emails sent
const velocity_check_emails = 10; // check velocity after every 10 emails sent

const stateMultiplier = {
  "active": 1.0,
  "warming": 0.8,
  "decreased": 0.3,
  "cooling": 0.05,
  "blacklisted": 0
}

const stateOrder = ["active", "warming", "decreased", "cooling", "blacklisted"] as const;

function worseOf(current: typeof stateOrder[number], next: typeof stateOrder[number]) {
  return stateOrder.indexOf(next) > stateOrder.indexOf(current) ? next : current;
}

function resetDomainStats(domainObj: any, currentISO: string) {
    domainObj.last_used = currentISO;
    domainObj.last_sent = 0;
    domainObj.last_bounced = 0;
    domainObj.last_failed = 0;
    domainObj.last_complaint = 0;
}

export async function getDomain() {
    const db = await dbPromise;

    const domainDetails = await db.all('select * from sending_domains');

    /*
        Domains to be included are in active, warming or decreased state

        Status Modifiers for different statuses:

            1. active: 1.0
            2. warming: 0.2
            3. decreased: 0.1
    */
    const pool = [];

    for (const obj of domainDetails) {
        const domainName = obj.domain_name;
        const now = new Date();
        const currentISO = now.toISOString().replace('T', ' ').substring(0, 19);
        const currentTime = now.getTime();
        const lastUsedTime = new Date(obj.last_used).getTime();
        const diff = currentTime - lastUsedTime;
        const complaintRate = (obj.last_complaint/obj.last_sent) || 0;
        const bounceRate = (obj.last_bounced/obj.last_sent) || 0;
        const failureRate = (obj.last_failed/obj.last_sent) || 0;
        const prevStatus = obj.status;
        let statusChanged = false;

        if (obj.status === "cooling" && diff >= cooling_period) {
            statusChanged = true;
            obj.status = "decreased";
        }

        if (obj.score < 300 && (diff >= state_check_period || obj.last_sent >= state_check_emails)) {
            statusChanged = true;
            obj.status = "blacklisted";
        }

        if (statusChanged && obj.status != prevStatus) {
            await db.run('update sending_domains set status = ?, last_used = ?, last_sent = ?, last_bounced = ?, last_complaint = ?, last_failed = ? where domain_name = ?', [obj.status, currentISO, 0, 0, 0, 0, domainName]);
            resetDomainStats(obj, currentISO);

            if (obj.status === "blacklisted" || obj.status === "cooling" ) {
                continue;
            }
        }

        if (diff >= velocity_check_period && obj.last_sent >= velocity_check_emails) {
            if (complaintRate >= 0.01 || bounceRate >= 0.1 || failureRate >= 0.5) {
                await db.run('update sending_domains set status = ?, last_used = ?, last_sent = ?, last_bounced = ?, last_complaint = ?, last_failed = ? where domain_name = ?', ["blacklisted", currentISO, 0, 0, 0, 0, domainName]);
                obj.status = "blacklisted";
                resetDomainStats(obj, currentISO);
                continue;
            } else if (complaintRate >= 0.003 || bounceRate >= 0.03 || failureRate >= 0.2) {
                obj.status = worseOf(obj.status, "cooling");
                await db.run('update sending_domains set status = ?, last_used = ?, last_sent = ?, last_bounced = ?, last_complaint = ?, last_failed = ? where domain_name = ?', [obj.status, currentISO, 0, 0, 0, 0, domainName]);
                resetDomainStats(obj, currentISO);
                continue;
            } else if (complaintRate >= 0.001 || bounceRate >= 0.01 || failureRate >= 0.1) {
                obj.status = worseOf(obj.status, "decreased");
                await db.run('update sending_domains set status = ?, last_used = ?, last_sent = ?, last_bounced = ?, last_complaint = ?, last_failed = ? where domain_name = ?', [obj.status, currentISO, 0, 0, 0, 0, domainName]);
            } else if (complaintRate >= 0.0005 || bounceRate >= 0.005 || failureRate >= 0.05) {
                obj.status = worseOf(obj.status, "warming");
                await db.run('update sending_domains set status = ?, last_used = ?, last_sent = ?, last_bounced = ?, last_complaint = ?, last_failed = ? where domain_name = ?', [obj.status, currentISO, 0, 0, 0, 0, domainName]);
            }
            resetDomainStats(obj, currentISO);
        }
        
        if (obj.current_count >= obj.daily_limit || obj.status === "cooling" || obj.status === "blacklisted") {
            continue;
        }
        
        const domainWeight = ((obj.score/1000) ** 2) * stateMultiplier[obj.status as keyof typeof stateMultiplier];

        pool.push({
            domain: domainName,
            score: obj.score,
            weight: domainWeight
        })
    }  
    const chosenDomain = await pickWeighted(pool);

    if (!chosenDomain) {
        console.error("No domain available to send email!");
        return null;
    }
    console.log(chosenDomain);

    return chosenDomain;
}