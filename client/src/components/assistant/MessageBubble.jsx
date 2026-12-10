import { Link } from "react-router-dom";
import { HiOutlineExclamationCircle } from "react-icons/hi";

import RichText from "./RichText";
import { AssistantHotelCard, AssistantPackageCard, ItineraryCard } from "./AssistantCards";

const isSafeHttpUrl = (href) => typeof href === "string" && /^https:\/\//i.test(href);

function MessageBubble({ message, isSignedIn, contact, onRetry, onNavigate }) {
  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <p className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-sm bg-saffron-500 px-4 py-2.5 text-sm text-white shadow-sm">
          {message.content}
        </p>
      </div>
    );
  }

  if (message.error) {
    const limited = message.code === "ASSISTANT_LIMIT";
    return (
      <div className="rounded-2xl rounded-bl-sm bg-white px-4 py-3 text-sm text-ink-700 shadow-sm ring-1 ring-saffron-200" role="alert">
        <p className="flex items-start gap-2">
          <HiOutlineExclamationCircle className="mt-0.5 h-4 w-4 flex-none text-saffron-600" aria-hidden />
          <span>{message.content}</span>
        </p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {!limited && message.retryText && (
            <button
              type="button"
              onClick={() => onRetry(message)}
              className="rounded-full bg-saffron-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-saffron-600"
            >
              Try again
            </button>
          )}
          {limited && !isSignedIn && (
            <Link to="/login" onClick={onNavigate} className="rounded-full bg-saffron-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-saffron-600">
              Sign in
            </Link>
          )}
          {isSafeHttpUrl(contact?.whatsappHref) && (
            <a
              href={contact.whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border border-ink-900/15 px-3 py-1.5 text-xs font-semibold text-ink-900 hover:border-saffron-500 hover:text-saffron-600"
            >
              Chat with our team
            </a>
          )}
        </div>
      </div>
    );
  }

  const { packages = [], hotels = [], itinerary } = message;

  return (
    <div className="space-y-3">
      <div className="max-w-[92%] break-words rounded-2xl rounded-bl-sm bg-white px-4 py-3 text-sm leading-relaxed text-ink-700 shadow-sm ring-1 ring-ink-900/5">
        <RichText text={message.content} />
      </div>
      {itinerary?.days?.length > 0 && <ItineraryCard itinerary={itinerary} />}
      {packages.length > 0 && (
        <div className="space-y-3" aria-label="Recommended packages">
          {packages.map((p) => (
            <AssistantPackageCard key={p.slug} pkg={p} onNavigate={onNavigate} />
          ))}
        </div>
      )}
      {hotels.length > 0 && (
        <div className="space-y-2" aria-label="Recommended hotels">
          {hotels.map((h) => (
            <AssistantHotelCard key={h.slug} hotel={h} onNavigate={onNavigate} />
          ))}
        </div>
      )}
    </div>
  );
}

export default MessageBubble;
