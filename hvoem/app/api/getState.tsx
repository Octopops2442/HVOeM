import { updateDb } from "@/database/updateDb";

const cooling_period = 24 * 60 * 60 * 1000; // 24 hours in milliseconds
const suspended_period = 2 * 24 * 60 * 60 * 1000; // 2 days in milliseconds
const inactivity_period = 16 * 24 * 60 * 60 * 1000; // 16 days in milliseconds
const stale_period = 7 * 24 * 60 * 60 * 1000; // 7 days in milliseconds

function resetStats(obj: any, currentISO: string) {
    obj.last_used = currentISO;
    obj.last_sent = 0;
    obj.last_bounced = 0;
    obj.last_failed = 0;
    obj.last_complaint = 0;
}

export async function getState(obj: any, complaintRate: number, bounceRate: number, failureRate: number, isEmail: boolean) {
    const currentISO = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const currentTime = new Date().getTime();
    const lastUsedTime = new Date(obj.last_used).getTime();
    const diff = currentTime - lastUsedTime;
    const prevStatus = obj.status;
    let statusChanged = false;

    if (obj.status === "burned" || obj.status === "blacklisted") {
        return obj;
    } else if (obj.status === "cooling" && diff >= cooling_period) {
        obj.status = "decreased";
        statusChanged = true;
    } else if (obj.status === "warming") {
        if (obj.score >= 870 && complaintRate < 0.0005 && bounceRate < 0.01 && failureRate < 0.05) {
            obj.status = "active";
            statusChanged = true;
        } else if (obj.score >= 500 && obj.score < 700) {
            obj.status = "decreased";
            statusChanged = true;
        } else if (obj.score < 500 && obj.score >= 300) {
            obj.status = "cooling";
            statusChanged = true;
        }
    } else if (obj.status === "decreased") {
        if (obj.score >= 700 && complaintRate < 0.001 && bounceRate < 0.02 && failureRate < 0.1) {
            obj.status = "warming";
            statusChanged = true;
        } else if (obj.score < 500 && obj.score >= 300) {
            obj.status = "cooling";
            statusChanged = true;
        }
    } else if (obj.status === "active") {
        if (diff >= inactivity_period || complaintRate >= 0.0005 || bounceRate >= 0.01 || failureRate >= 0.05 || obj.score < 870) {
            obj.status = "warming";
            statusChanged = true;
        } else if (obj.score < 700 && obj.score >= 500) {
            obj.status = "decreased";
            statusChanged = true;
        } else if (obj.score < 500 && obj.score >= 300) {
            obj.status = "cooling";
            statusChanged = true;
        }
    } else if (obj.status === "suspended" && diff >= suspended_period) {
        obj.status = "throttled";
        statusChanged = true;
    } else if (obj.status === "stale") {
        if (obj.score >= 820 && complaintRate < 0.0005 && bounceRate < 0.01 && failureRate < 0.05) {
            obj.status = "healthy";
            statusChanged = true;
        } else if (obj.score >= 450 && obj.score < 650) {
            obj.status = "throttled";
            statusChanged = true;
        } else if (obj.score < 450 && obj.score >= 250) {
            obj.status = "suspended";
            statusChanged = true;
        }
    } else if (obj.status === "throttled" ) {
        if (obj.score >= 650 && complaintRate < 0.001 && bounceRate < 0.02 && failureRate < 0.1) {
            obj.status = "stale";
            statusChanged = true;
        } else if (obj.score < 450 && obj.score >= 250) {
            obj.status = "suspended";
            statusChanged = true;
        }
    } else if (obj.status === "healthy") {
        if (diff >= stale_period || complaintRate >= 0.0005 || bounceRate >= 0.01 || failureRate >= 0.05 || obj.score < 820) {
            obj.status = "stale";
            statusChanged = true;
        } else if (obj.score < 650 && obj.score >= 450) {
            obj.status = "throttled";
            statusChanged = true;
        } else if (obj.score < 450 && obj.score >= 250) {
            obj.status = "suspended";
            statusChanged = true;
        }
    }

    if (isEmail && obj.score < 250) {
        obj.status = "burned";
        statusChanged = true;
    } else if (!isEmail && obj.score < 300) {
        obj.status = "blacklisted";
        statusChanged = true;
    }

    if (statusChanged && obj.status != prevStatus) {
        if (isEmail) {
            await updateDb(obj, currentISO, true);
        } else {
            await updateDb(obj, currentISO, false);
        }
        resetStats(obj, currentISO);
    }
    
    return obj;
}  