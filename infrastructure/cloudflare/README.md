# Cloudflare infrastructure

| Service        | Intended use                                                                                                                             |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| DNS            | Set the application domain records to **DNS only**, using the values Vercel provides for the domain.                                     |
| R2             | Store site assets when a feature needs object storage. Scope R2 credentials to the relevant bucket and keep the access keys server-side. |
| Workers        | Place future Worker code in `apps/workers` and Cloudflare-specific configuration here.                                                   |
| Queues         | Define queues and consumers with the Worker that handles the corresponding background work.                                              |
| Scheduled Jobs | Use Worker Cron Triggers for timed jobs and document each schedule with its handler.                                                     |
