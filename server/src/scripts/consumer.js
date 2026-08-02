/**
 * Kafka consumer worker.
 *
 * A SEPARATE PROCESS from the API. Run it with `npm run consumer`.
 *
 * This is the half of the architecture that makes Kafka worth having: the API
 * records the money and publishes an event, then returns. This process picks
 * the event up and does the slow work — emails, notifications, analytics —
 * without anyone waiting on it.
 *
 * Because it is its own process it can be restarted, scaled to several
 * instances, or fall behind during a spike, and the checkout path is unaffected.
 *
 * If KAFKA_BROKERS is not set this exits immediately with an explanation,
 * because without Kafka the API already runs the handlers inline and a
 * consumer would have nothing to consume.
 */
import "dotenv/config";

import env from "../config/env.js";
import { connectDB } from "../config/db.js";
import { createConsumer, TOPICS } from "../config/kafka.js";
import { handleEvent } from "../services/eventHandlers.js";

const GROUP_ID = "viatrip-side-effects";

async function start() {
  if (!env.kafka.brokers.length) {
    console.log(
      "\n[consumer] KAFKA_BROKERS is not set.\n" +
        "[consumer] The API is running its event handlers inline, so there is\n" +
        "[consumer] nothing for this worker to do. Set KAFKA_BROKERS to enable it.\n"
    );
    process.exit(0);
  }

  // Handlers read from MongoDB, so this process needs its own connection.
  await connectDB();

  const consumer = createConsumer(GROUP_ID);
  await consumer.connect();

  await consumer.subscribe({
    topics: [TOPICS.BOOKING, TOPICS.PAYMENT, TOPICS.REFUND],
    /**
     * Start at the newest message on a brand-new consumer group.
     *
     * `fromBeginning: true` would replay the entire topic history the first
     * time this runs — meaning every past booking would get its confirmation
     * email re-sent. For side effects that reach real people, starting at the
     * end is the safe default.
     */
    fromBeginning: false,
  });

  console.log(`[consumer] listening on ${Object.values(TOPICS).join(", ")}`);

  await consumer.run({
    eachMessage: async ({ topic, partition, message }) => {
      let event;

      try {
        event = JSON.parse(message.value.toString());
      } catch {
        // A malformed message must not stop the partition. Log and move on —
        // otherwise one bad byte blocks every later message behind it.
        console.error(`[consumer] unparseable message on ${topic}[${partition}] — skipping`);
        return;
      }

      const started = Date.now();

      try {
        const handled = await handleEvent(event.type, event.payload);

        if (handled) {
          console.log(
            `[consumer] ${event.type} (${event.id}) handled in ${Date.now() - started}ms`
          );
        } else {
          // A newer producer emitting an event this worker doesn't know about.
          console.log(`[consumer] no handler for ${event.type} — ignored`);
        }
      } catch (err) {
        /**
         * Swallow, don't rethrow.
         *
         * Throwing here makes kafkajs retry the message, and if it fails
         * deterministically (a dead email address, say) it becomes a poison
         * message that blocks the partition forever. A production system would
         * route these to a dead-letter topic after N attempts; for this project
         * the failure is logged and the offset advances.
         */
        console.error(`[consumer] handler failed for ${event.type}:`, err.message);
      }
    },
  });

  const shutdown = async (signal) => {
    console.log(`\n[consumer] ${signal} — disconnecting`);
    await consumer.disconnect().catch(() => {});
    process.exit(0);
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

start().catch((err) => {
  console.error("[consumer] failed to start:", err);
  process.exit(1);
});
