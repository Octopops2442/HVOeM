import IORedis from "ioredis";

const redisURL = process.env.REDIS_URL;

if (!redisURL) {
    throw new Error("REDIS_URL is not defined in environment variables");
}

export const connection = new IORedis(redisURL, {
    maxRetriesPerRequest: null,
});