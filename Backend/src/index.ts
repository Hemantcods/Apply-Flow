import app from "./app";
import { connectDB } from "./db/index";
import { env } from "./config/env";
import { recoverInterruptedScrapeJobs } from "./modules/scrapeJob/scrapeJob.service";
import { recoverInterruptedBatches } from "./modules/application/application.service";
import {
  ApplicationBatchModel,
  ApplicationModel,
} from "./modules/application/application.model";

const PORT = env.PORT;

async function startServer() {
  await connectDB();

  // Align existing indexes with the schema (e.g. drop the old unique
  // application index so failed/retried records can coexist).
  await Promise.all([
    ApplicationModel.syncIndexes(),
    ApplicationBatchModel.syncIndexes(),
  ]).catch((error) => {
    console.error("Failed to sync application indexes", error);
  });

  const [scrapeJobs, batches] = await Promise.all([
    recoverInterruptedScrapeJobs().catch((error) => {
      console.error("Failed to recover scrape jobs", error);
      return 0;
    }),
    recoverInterruptedBatches().catch((error) => {
      console.error("Failed to recover application batches", error);
      return 0;
    }),
  ]);

  if (scrapeJobs || batches) {
    console.log(
      `Recovered ${scrapeJobs} scrape job(s) and ${batches} application batch(es) from a previous run`,
    );
  }

  app.listen(PORT, () => {
    console.log(`ApplyFlow API listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
