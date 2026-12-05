import { Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge, Button, Card, CardContent } from '../components/ui/index.js';

/**
 * Explicit placeholder screen for Phase 2+ modules so future features
 * are never presented as functional during Phase 1.
 */
export function PlaceholderModulePage({ title, phaseLabel = 'Upcoming Phase', description }) {
  return (
    <Card>
      <CardContent className="flex flex-col items-center justify-center py-14 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft text-accent">
          <Clock className="h-6 w-6" aria-hidden="true" />
        </div>
        <div className="mt-4 flex items-center gap-2">
          <h1 className="text-xl font-semibold text-text-primary">{title}</h1>
          <Badge variant="accent">{phaseLabel}</Badge>
        </div>
        <p className="mt-2 max-w-lg text-sm text-text-secondary">
          {description ||
            `${title} is not part of Phase 1 and will be enabled in ${phaseLabel}. Use Cafe Profile and Branches to finish configuring your workspace.`}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to="/app">
            <Button variant="primary">Return to Workspace Home</Button>
          </Link>
          <Link to="/app/cafe">
            <Button variant="outline">View Cafe Profile</Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
