const workerName = process.env.PASSOS_WORKER_NAME ?? 'default';

process.stdout.write(
  JSON.stringify({
    level: 'info',
    message: 'PassOS worker foundation ready',
    worker: workerName,
  }) + '\n',
);
