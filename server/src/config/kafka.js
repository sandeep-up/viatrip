import { Kafka, logLevel } from "kafkajs";

import env from "./env.js";

/**
 * Kafka connection.
 *
 * WHY KAFKA IS HERE AT ALL — the honest version.
 *
 * A single Express process does not *need* a message broker. What it buys is
 * decoupling: today, confirming a payment also sends an email, writes a
 * notification, and updates counters, all inside the HTTP request. The
 * customer waits for the email provider to respond, and if Resend is slow the
 * checkout feels slow.
 *
 * Publishing an event instead means the request finishes as soon as the money
 * is recorded. A separate consumer handles the side effects, can retry on its
 * own, and can be scaled or deployed independently. If the email service is
 * down for ten minutes, the events wait in the topic instead of being lost.
 *
 * DESIGN RULE (same as Redis): Kafka is optional. With no KAFKA_BROKERS set,
 * `eventBus.publish` runs the handlers inline — identical behaviour, just
 * without the decoupling. The production deployment runs without it.
 */

let kafka = null;
let producer = null;
let status = "disabled"; // disabled | connecting | ready | failed

export const TOPICS = Object.freeze({
  BOOKING: "viatrip.booking",
  PAYMENT: "viatrip.payment",
  REFUND: "viatrip.refund",
});

function getKafka() {
  if (!env.kafka.brokers.length) return null;

  if (!kafka) {
    kafka = new Kafka({
      clientId: env.kafka.clientId,
      brokers: env.kafka.brokers,
      // kafkajs is extremely chatty at INFO; only surface real problems.
      logLevel: logLevel.ERROR,
      retry: { retries: 3, initialRetryTime: 300 },
      ...(env.kafka.ssl ? { ssl: true } : {}),
      ...(env.kafka.username
        ? {
            sasl: {
              mechanism: env.kafka.mechanism,
              username: env.kafka.username,
              password: env.kafka.password,
            },
          }
        : {}),
    });
  }

  return kafka;
}

/**
 * Connect the producer. Called once at boot; safe to call again.
 *
 * Failure is logged, not thrown — the app runs without Kafka.
 */
export async function initKafkaProducer() {
  const instance = getKafka();
  if (!instance) return null;

  if (producer && status === "ready") return producer;

  try {
    status = "connecting";
    producer = instance.producer({
      allowAutoTopicCreation: true,
      // Wait for the leader only. Full ISR acks would be right for financial
      // records; these are side-effect triggers where the database is already
      // the source of truth, so latency matters more than durability here.
      idempotent: false,
    });

    await producer.connect();
    status = "ready";
    console.log(`[kafka] producer connected → ${env.kafka.brokers.join(", ")}`);
    return producer;
  } catch (err) {
    status = "failed";
    producer = null;
    console.warn(`[kafka] unavailable (${err.message}) — events will run inline`);
    return null;
  }
}

export const getProducer = () => (status === "ready" ? producer : null);
export const isKafkaReady = () => status === "ready";
export const kafkaStatus = () => status;

/** Build a consumer. Used by the standalone worker, not by the API process. */
export function createConsumer(groupId) {
  const instance = getKafka();
  if (!instance) return null;
  return instance.consumer({ groupId });
}

export async function closeKafka() {
  if (producer) {
    await producer.disconnect().catch(() => {});
    producer = null;
    status = "disabled";
  }
}
