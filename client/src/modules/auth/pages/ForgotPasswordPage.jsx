import { ArrowLeft, Info } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/index.js';

/**
 * Explicit unavailable/planned state for forgot-password since the backend
 * does not currently expose a password-reset endpoint.
 */
export function ForgotPasswordPage() {
  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <div className="flex items-center gap-2.5">
          <Info className="h-5 w-5 text-accent" aria-hidden="true" />
          <CardTitle className="text-xl">Password Reset Unavailable</CardTitle>
        </div>
        <CardDescription>
          Self-service password recovery is not yet enabled on the CafeFlow API.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-text-secondary">
          If you are unable to sign in, please contact your cafe primary owner or platform
          support to verify your account access.
        </p>
        <Link to="/login" className="inline-block">
          <Button variant="outline">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Sign In
          </Button>
        </Link>
      </CardContent>
    </Card>
  );
}
