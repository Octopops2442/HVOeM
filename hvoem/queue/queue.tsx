import { Queue } from "bullmq";
import { connection } from "./redis";

export const emailQueue = new Queue("emailQueue", {
    connection,
    defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 2000,
    },
    removeOnComplete: true,
    removeOnFail: false,
  },
});