import { Queue, Worker, QueueEvents } from 'bullmq';
import { config } from '../config';

export const taskQueue = new Queue('taxflow-tasks', { connection: { url: config.redis.url } });
export const queueEvents = new QueueEvents('taxflow-tasks', { connection: { url: config.redis.url } });

export function startWorker(): void {
  const worker = new Worker('taxflow-tasks', async job => {
    switch (job.name) {
      case 'process-webhook':
        break;
      case 'generate-export':
        break;
      case 'cleanup-expired':
        break;
      case 'process-document':
        break;
    }
  }, { connection: { url: config.redis.url } });

  worker.on('completed', job => console.log(`Job ${job.id} completed`));
  worker.on('failed', (job, err) => console.error(`Job ${job?.id} failed:`, err));
}
