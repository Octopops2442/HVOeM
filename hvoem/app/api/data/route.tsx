import { NextResponse } from "next/server";
import sqlite3 from "sqlite3";
import { open } from 'sqlite';

export async function GET() {
    try {
        const db = await open({
            filename: './stats.db',
            driver: sqlite3.Database
        });

        const data = await db.all('select * from processed_jobs');

        return NextResponse.json(data);
    } catch (error) {
        return NextResponse.json({ error: 'Failed to fetch data' }, { status: 500 });
    }
}