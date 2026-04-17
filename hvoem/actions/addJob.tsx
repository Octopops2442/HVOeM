"use server";

import { join } from 'path';
import { ParseCSV } from '@/app/api/parseCSV';
import { emailQueue } from '@/queue/queue';
import { getEmail } from '@/app/api/getEmail';
import { replaceData } from '@/app/api/replaceData';
import { randomUUID } from 'crypto';
import { redirect } from 'next/navigation';

export async function AddJob(formData: FormData) {
    const subject = formData.get("subject");
    const body = formData.get("body");
    const campaignID = randomUUID();
    
    const rcvPath = join(process.cwd(), 'public/uploads', "rcvFile.csv");
    const sndPath = join(process.cwd(), 'public/uploads', "sndFile.csv");

    const [rcvData, sndData] = await ParseCSV(rcvPath, sndPath);
    
    for (const rcv of rcvData) {
        const email = await getEmail();

        if (!email) {
            console.error("No email available to send job!");
            return;
        }
    
        const jobSubject = await replaceData(subject as string, rcv);
        const jobBody = await replaceData(body as string, rcv);

        console.log("The body: ", jobBody);

        await emailQueue.add("sendEmail", {
            to: rcv.ReceiverEmail,
            from: email.email,
            subject: jobSubject,
            body: jobBody,
            campaignID: campaignID,
            jobID: `${campaignID}-${email.email}`
        });
    }
    redirect("/stats");
}