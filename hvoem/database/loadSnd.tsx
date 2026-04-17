"use server";

import { dbPromise } from "./db";

export async function loadSnd(senderEmails: any[]) {
    if (!senderEmails.length) return;

    const db = await dbPromise;

    const keys = Object.keys(senderEmails[0]);
    const columnNames = ["sender", "domain", "createdAt"];

    const rowPlaceholder = `(${keys.map(() => "?").join(", ")})`;
    const allPlaceholders = senderEmails.map(() => rowPlaceholder).join(", ");

    const flatValues = senderEmails.flatMap(obj => 
        keys.map(key => {
            const val = obj[key];
            return typeof val === 'string' ? val.trim() : val;
        })
    );

    const query = `
        INSERT INTO sender_stats (${columnNames})
        VALUES ${allPlaceholders}
        ON CONFLICT(sender) DO NOTHING;
    `;

    try {
        await db.exec("BEGIN TRANSACTION");
        await db.run(query, flatValues);
        await db.exec("COMMIT");
    } catch (error) {
        await db.exec("ROLLBACK");
        console.error("Failed to insert senders:", error);
        throw error;
    }

    const uniqueValues = [...new Set(senderEmails.map(item => item.Domain))];
    const domainDetails = uniqueValues.map(dmn => {
        return {domain_name: dmn}
    });
    const domainKeys = Object.keys(domainDetails[0]);
    const domainColumnNames = ["domain_name"];
    const domainRowPlaceholder = `(${domainKeys.map(() => "?").join(", ")})`;
    const domainAllPlaceholders = domainDetails.map(() => domainRowPlaceholder).join(", ");

    const domainValues = domainDetails.flatMap((obj: any) => 
        domainKeys.map(key => {
            const val = obj[key];
            return typeof val === 'string' ? val.trim() : val;
        })
    );

    const domainQuery = `
        INSERT INTO sending_domains (${domainColumnNames})
        VALUES ${domainAllPlaceholders}
        ON CONFLICT(domain_name) DO NOTHING;
    `;

        try {
        await db.exec("BEGIN TRANSACTION");
        await db.run(domainQuery, domainValues);
        await db.exec("COMMIT");
    } catch (error) {
        await db.exec("ROLLBACK");
        console.error("Failed to insert domains:", error);
        throw error;
    }
}