import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-6 text-center">
      <p className="theme-accent font-mono text-sm font-semibold">404</p>
      <h1 className="max-w-xl text-4xl font-semibold tracking-tight theme-text-strong">
        We couldn’t find that page.
      </h1>
      <p className="max-w-xl text-base leading-8 theme-text-muted">
        Try returning to the homepage or open the newsroom, workspace, or organizer dashboard from the main navigation.
      </p>
      <Link
        href="/"
        className="theme-button-primary px-6 py-3 text-sm"
      >
        Back home
      </Link>
    </div>
  );
}
