import Link from "next/link";

export default function NotFound() {
  return (
    <div className="panel mx-auto max-w-md text-center">
      <h1 className="mb-2 text-2xl font-bold">We couldn't find that page</h1>
      <p className="mb-4 text-muted">It may have moved, or you may not have access to it.</p>
      <Link className="btn" href="/">Go to the home page</Link>
    </div>
  );
}
