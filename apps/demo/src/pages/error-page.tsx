import type { ErrorComponentProps } from "@tanstack/react-router";
import { Link, useRouter } from "@tanstack/react-router";
import { AlertTriangle, Compass } from "lucide-react";
import { useCallback, useEffect, useRef } from "react";
import type { AnimatedIconHandle } from "../icons";
import { RotateCCWIcon } from "../icons";
import { captureException } from "../lib/analytics";

export const ErrorPage = ({ error }: ErrorComponentProps) => {
  const router = useRouter();
  const iconRef = useRef<AnimatedIconHandle>(null);
  const start = useCallback(() => iconRef.current?.startAnimation(), []);
  const stop = useCallback(() => iconRef.current?.stopAnimation(), []);

  useEffect(() => {
    captureException(error);
  }, [error]);

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center justify-center px-6 py-24 text-center">
      <div className="mb-6 flex size-16 items-center justify-center rounded-full bg-red-500/15">
        <AlertTriangle className="text-red-400" size={28} />
      </div>
      <h1 className="text-text-primary mb-2 text-2xl font-bold">Something went wrong</h1>
      <p className="text-text-muted mb-6">
        {error instanceof Error ? error.message : "An unexpected error occurred."}
      </p>
      <button
        className="lt-control lt-control--accent-soft bg-accent/15 text-accent-text flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold"
        onClick={() => router.invalidate()}
        onMouseEnter={start}
        onMouseLeave={stop}
        type="button"
      >
        <RotateCCWIcon className="lt-icon-cap" ref={iconRef} size={14} />
        Try again
      </button>
    </div>
  );
};

export const NotFoundPage = () => (
  <div className="mx-auto flex max-w-xl flex-col items-center justify-center px-6 py-24 text-center">
    <div className="bg-accent/15 mb-6 flex size-16 items-center justify-center rounded-full">
      <Compass className="text-accent-text" size={28} />
    </div>
    <h1 className="text-text-primary m-0 text-2xl font-bold">Page not found</h1>
    <p className="text-text-muted mt-3 text-sm">There is nothing at this address.</p>
    <Link
      className="lt-control lt-nav-link border-border-secondary text-text-primary mt-6 rounded-md border px-4 py-2 text-sm no-underline"
      to="/"
    >
      Back to the docs
    </Link>
  </div>
);
