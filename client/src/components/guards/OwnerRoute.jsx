import { ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';
import { Button, Card, CardContent } from '../ui/index.js';

/**
 * UI-level guard for owner-only pages or sections.
 * Backend authorization remains the authoritative security boundary.
 */
export function OwnerRoute({ children }) {
  const { user } = useAuth();

  if (!user?.isOwner) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-warning-soft text-warning">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-text-primary">Owner Access Required</h2>
          <p className="mt-1.5 max-w-md text-sm text-text-secondary">
            Only cafe owners can modify these settings. Contact your cafe owner for access.
          </p>
          <Link to="/app" className="mt-5">
            <Button variant="outline">Back to Workspace</Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  return children;
}
