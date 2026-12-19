import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Page not found – UK Public Sector Code by Organisation',
};

export default function NotFound() {
  return (
    <div className="max-w-lg">
      <h1 className="text-3xl md:text-4xl tracking-tight font-bold mb-4">Page not found</h1>
      <p className="text-grey mb-6">
        The page you&apos;re looking for doesn&apos;t exist. It may have been moved or the URL may be incorrect.
      </p>
      <Link
        href="/"
        className="text-brand underline hover:text-dark-brand focus:outline-2 focus:outline-brand"
      >
        Go to homepage
      </Link>
    </div>
  );
}
