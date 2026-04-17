import { Worker } from "bullmq";
import { connection } from "@/queue/redis";
import { getTransporter } from "@/app/api/getNodeMailer";
import { dbPromise } from "@/database/db";
import { getState } from "@/app/api/getState";
import getScore from "@/app/api/getScore";
import getDomainScore from "@/app/api/getDomainScore";

const worker = new Worker("emailQueue", async job => {
        const db = await dbPromise;
        const { to, from, subject, body, campaignID, jobID } = job.data;
    
        let outcome = "success";

        const info = await (await getTransporter()).sendMail({
            from,
            to,
            subject,
            html: body
        });
        
        const rand = Math.random();

        if (rand < 0.1) outcome = "complaint";
        else if (rand < 0.2) outcome = "bounce";
        else if (rand < 0.3) outcome = "failure";
    
        let emailObj = await db.get('select * from sender_stats where sender = ?', [from]);
        let domainObj = await db.get('select * from sending_domains where domain_name = ?', [emailObj.domain]);

        try {
            await db.run('insert into processed_jobs (campaign_id, send_id, outcome, sender_email, receiver_email) values (?, ?, ?, ?, ?)', [campaignID, jobID, outcome, from, to]);
        } catch(error) {
            console.error("Got an error while inputting values: ", error);
            throw error;
        }

        if (outcome === "complaint") {
            emailObj.complaints += 1;
            emailObj.last_complaint += 1;
            domainObj.complaints += 1;
            domainObj.last_complaint += 1;
        } else if (outcome === "bounce") {
            emailObj.bounced += 1;
            emailObj.last_bounced += 1;
            domainObj.bounced += 1;
            domainObj.last_bounced += 1;
        } else if (outcome === "failure") {
            emailObj.failed += 1;
            emailObj.last_failed += 1;
            domainObj.failed += 1;
            domainObj.last_failed += 1;
        }
        emailObj.sent += 1;
        emailObj.last_sent += 1;
        emailObj.current_count += 1;
        domainObj.sent += 1;
        domainObj.last_sent += 1;
        domainObj.current_count += 1;

        const complaintRate = (emailObj.complaints/emailObj.sent) || 0;
        const bounceRate = (emailObj.bounced/emailObj.sent) || 0;
        const failureRate = (emailObj.failed/emailObj.sent) || 0;
        const domainComplaintRate = (domainObj.complaints/domainObj.sent) || 0;
        const domainBounceRate = (domainObj.bounced/domainObj.sent) || 0;
        const domainFailureRate = (domainObj.failed/domainObj.sent) || 0;

        // console.log("This is before the worker is processing email:");
        // console.log(emailObj);
        // console.log("This is before the worker is processing domain:");
        // console.log(domainObj);

        emailObj.score = getScore(emailObj, emailObj.score);
        domainObj.score = getDomainScore(domainObj, domainObj.score);
        
        try {
            emailObj = await getState(emailObj, complaintRate, bounceRate, failureRate, true);
            domainObj = await getState(domainObj, domainComplaintRate, domainBounceRate, domainFailureRate, false);

            // console.log("This is after the worker has done processing email:");
            // console.log(emailObj);
            // console.log("This is after the worker has processing domain:");
            // console.log(domainObj);
        } catch (error) {
            console.error("Error updating database:", error);
        }
    },
    {
        connection,
        concurrency: 1,
        limiter: {
            max: 100,
            duration: 60000,
        }
    }
);