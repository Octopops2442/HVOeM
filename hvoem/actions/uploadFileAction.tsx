"use server";

import { writeFile } from 'fs/promises';
import { redirect } from 'next/navigation';
import { join } from 'path';
import { ParseCSV } from '@/app/api/parseCSV';
import { initDb } from '@/database/init';
import { loadSnd } from '@/database/loadSnd';

export async function uploadFileAction(formData: FormData) {
    let headersSerializedData, rcvData, sndData;
    const rcvFile = formData.get("rcvCSV") as File;
    const sndFile = formData.get("sndCSV") as File;

    if (!rcvFile || !sndFile) return;

    console.log(rcvFile.name, rcvFile.size, rcvFile.type);
    console.log(sndFile.name, sndFile.size, sndFile.type);

    try {
        const rcvArrayBuffer = await rcvFile.arrayBuffer();
        const sndArrayBuffer = await sndFile.arrayBuffer();
        const rcvBuffer = Buffer.from(rcvArrayBuffer);
        const sndBuffer = Buffer.from(sndArrayBuffer);

        const rcvPath = join(process.cwd(), 'public/uploads', "rcvFile.csv");
        const sndPath = join(process.cwd(), 'public/uploads', "sndFile.csv");
        await writeFile(rcvPath, rcvBuffer);
        await writeFile(sndPath, sndBuffer);

        [rcvData, sndData] = await ParseCSV(rcvPath, sndPath);
        const headers = Object.keys(rcvData[0])
        headersSerializedData = encodeURIComponent(JSON.stringify(headers));
    } catch(error) {
        console.error("Error reading CSV: ", error);
        throw error;
    }

    // Initialising database before any database operations

    try {
        await initDb();
    } catch (error) {
        console.error("Failed to initialise the DB: ", error);
        throw error;
    }

    // Loading the sender data in sqlite3 for reputation data

    try {
        await loadSnd(sndData);
    } catch (error) {
        console.error("Failed to update the DB with senders emails: ", error);
        throw error;
    }

    redirect(`/form?headers=${headersSerializedData}`);
}