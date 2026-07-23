import { Link } from "react-router-dom";

function NotFound() {
  return (
    <section className="flex min-h-[85vh] flex-col items-center justify-center px-6 text-center">
      <p className="font-heading text-7xl font-bold text-saffron-500 md:text-8xl">
        404
      </p>
      <h1 className="mt-4 font-heading text-3xl font-bold text-ink-900 md:text-4xl">
        This path leads nowhere sacred
      </h1>
      <p className="mt-3 max-w-md text-ink-500">
        The page you're looking for has drifted off the pilgrim's trail.
      </p>
      <Link
        to="/"
        className="mt-8 rounded-full bg-saffron-500 px-8 py-3 text-sm font-semibold text-white shadow-[0_15px_35px_-10px_rgba(231,120,23,0.6)] transition-all hover:-translate-y-0.5 hover:bg-saffron-600"
      >
        Return home
      </Link>
    </section>
  );
}

export default NotFound;
