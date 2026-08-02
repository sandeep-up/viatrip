import crypto from "node:crypto";

import { getProducer, isKafkaReady, TOPICS } from "../config/kafka.js";
import { handleEvent } from "./eventHandlers.js";

/**
 * The event bus.
 *
 * One function — `publish` — with two execution modes:
 *
 *   Kafka available  → the event is written to a topic and the request returns
 *                      immediately. A separate consumer does the work.
 *   Kafka absent     → the handler runs inline, exactly as the code did before
 *                      Kafka existed.
 *
 * Callers do not know or care which. That is the point: the architecture can
 * gain a message broker without a single controller changing.
 *
 * `publish` NEVER THROWS. A booking that was paid for is paid for whether or
 * not its confirmation email went out, so a broker failure must not fail the
 * request that triggered it.
 */

/** Which topic each event type belongs to. */
const TOPIC_FOR = {
  "booking.confirmed": TOPICS.BOOKING,
  "booking.cancelled": TOPICS.BOOKING,
  "payment.verified": TOPICS.PAYMENT,
  "refund.processed": TOPICS.REFUND,
};

/**
 * Publish an event.
 *
 * @param {string} type    e.g. "booking.confirmed"
 * @param {Object} payload small and serialisable — ids, not documents
 */
export async function publish(type, payload = {}) {
  const event = {
    id: crypto.randomUUID(),
    type,
    payload,
    occurredAt: new Date().toISOString(),
  };

  if (isKafkaReady()) {
    try {
      await getProducer().send({
        topic: TOPIC_FOR[type] || TOPICS.BOOKING,
        messages: [
          {
            /**
             * Partition key.
             *
             * Kafka guarantees ordering only *within* a partition. Keying by
             * booking id puts every event for one booking on the same
             * partition, so "cancelled" can never be processed before
             * "confirmed" for the same booking — while different bookings
             * still spread across partitions and process in parallel.
             */
            key: payload.bookingId ? String(payload.bookingId) : event.id,
            value: JSON.stringify(event),
            headers: { "event-type": type },
          },
        ],
      });

      return { delivered: "kafka", eventId: event.id };
    } catch (err) {
      // The broker went away mid-flight. Fall through to inline so the side
      // effect still happens rather than being silently dropped.
      console.warn(`[events] Kafka publish failed for ${type}: ${err.message} — running inline`);
    }
  }

  // --- Inline fallback ---
  try {
    await handleEvent(type, payload);
    return { delivered: "inline", eventId: event.id };
  } catch (err) {
    console.error(`[events] inline handler failed for ${type}:`, err.message);
    return { delivered: "failed", eventId: event.id };
  }
}

/**
 * Publish without waiting.
 *
 * Use where the caller genuinely should not block — the HTTP response can be
 * sent while the event is still being written. Errors are swallowed by
 * `publish` itself, so the floating promise cannot produce an unhandled
 * rejection.
 */
export function publishAsync(type, payload = {}) {
  void publish(type, payload);
}

export { TOPICS };
