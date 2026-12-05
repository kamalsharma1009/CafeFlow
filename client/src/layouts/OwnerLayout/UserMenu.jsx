import { ChevronDown, LogOut, Settings, ShieldOff, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';
import { Badge, Dropdown, DropdownItem } from '../../components/ui/index.js';

/**
 * Header user account menu with profile summary, settings link, logout, and logout-all.
 */
export function UserMenu() {
  const { user, logout, logoutAll } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const handleLogoutAll = async () => {
    await logoutAll();
    navigate('/login', { replace: true });
  };

  return (
    <Dropdown
      align="right"
      trigger={
        <button
          type="button"
          aria-label="Open user menu"
          className="inline-flex items-center gap-2 rounded-md border border-border bg-surface px-2.5 py-1.5 text-sm hover:bg-subtle transition-colors"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-soft text-brand font-semibold text-xs">
            {user?.fullName?.charAt(0)?.toUpperCase() || <User className="h-4 w-4" />}
          </span>
          <span className="hidden md:block max-w-[140px] truncate text-left text-xs font-medium text-text-primary">
            {user?.fullName || 'Account'}
          </span>
          <ChevronDown className="h-3.5 w-3.5 text-text-muted" aria-hidden="true" />
        </button>
      }
    >
      <div className="border-b border-border px-3 py-2 mb-1">
        <p className="truncate text-sm font-medium text-text-primary">{user?.fullName || 'User'}</p>
        <p className="truncate text-xs text-text-secondary">{user?.email || '—'}</p>
        <div className="mt-1.5">
          <Badge variant={user?.isOwner ? 'primary' : 'neutral'}>
            {user?.isPrimaryOwner ? 'Primary Owner' : user?.isOwner ? 'Owner' : 'Staff'}
          </Badge>
        </div>
      </div>

      <DropdownItem icon={Settings} onClick={() => navigate('/app/settings')}>
        Workspace Settings
      </DropdownItem>
      <DropdownItem icon={LogOut} onClick={handleLogout}>
        Log out
      </DropdownItem>
      <DropdownItem icon={ShieldOff} danger onClick={handleLogoutAll}>
        Log out all devices
      </DropdownItem>
    </Dropdown>
  );
}
