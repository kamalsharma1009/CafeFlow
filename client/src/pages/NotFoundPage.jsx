import { Compass } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button, Card, CardContent } from '../components/ui/index.js';

/**
 * Fallback 404 page for unmatched routes.
 */
export function NotFoundPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-canvas px-4">
      <Card className="w-full max-w-md">
        <CardContent className="flex flex-col items-center py-12 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-subtle text-text-secondary">
            <Compass className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-xl font-semibold text-text-primary">Page Not Found</h1>
          <p className="mt-1.5 text-sm text-text-secondary">
            The route you requested does not exist in CafeFlow.
          </p>
          <Link to="/app" className="mt-6">
            <Button>Go to Workspace</Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
