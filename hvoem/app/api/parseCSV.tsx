"use server";

import fs from 'fs'
import { join } from 'path';
import csvParser from 'csv-parser';

export async function ParseCSV(rcvPath: string, sndPath: string) {
    // const rcvPath = join(process.cwd(), 'public/uploads', "rcvFile.csv");
    // const sndPath = join(process.cwd(), 'public/uploads', "sndFile.csv");

    const readCSV = (filePath: string): Promise<any[]> => {
        return new Promise((resolve, reject) => {
            const results: any[] = [];
        
            fs.createReadStream(filePath)
                .pipe(csvParser())
                .on('data', (data) => results.push(data))
                .on('end', () => resolve(results))
                .on('error', (error) => reject(error));
        });
    };

    try {
        const [rcvData, sndData] = await Promise.all([
            readCSV(rcvPath),
            readCSV(sndPath)
        ]);
        return [rcvData, sndData];
    } catch(error) {
        console.error("Error parsing CSV: ", error);
        throw error;
    }
} 