import { Copy, ExternalLink, Printer } from 'lucide-react';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { Badge, Button, Dialog } from '../../../components/ui/index.js';
import { useToast } from '../../../hooks/useToast.js';

/**
 * Offline QR Code preview & print modal.
 * Generates the QR data URL locally in browser memory so tokens are never sent externally.
 */
export function QrPreviewModal({ qr, open, onClose }) {
  const { showToast } = useToast();
  const [dataUrl, setDataUrl] = useState('');

  const guestUrl = qr ? `${window.location.origin}/m/${qr.token}` : '';

  useEffect(() => {
    let active = true;
    if (!open || !guestUrl) return undefined;

    QRCode.toDataURL(guestUrl, { width: 260, margin: 2 })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl('');
      });

    return () => {
      active = false;
    };
  }, [open, guestUrl]);

  if (!qr) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard?.writeText(guestUrl);
      showToast({ title: 'Link copied', description: 'Guest menu URL copied to clipboard.', variant: 'info' });
    } catch {
      showToast({ title: 'Copy failed', description: guestUrl, variant: 'warning' });
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={qr.label || (qr.table ? `Table ${qr.table.tableNumber} QR` : 'General Counter QR')}
      description="Scan or print this QR code for contactless guest ordering."
    >
      <div className="flex flex-col items-center space-y-4 text-center">
        <div className="flex items-center gap-2">
          <Badge variant="primary">{qr.type}</Badge>
          {qr.table && <Badge variant="accent">Table {qr.table.tableNumber}</Badge>}
        </div>

        <div className="rounded-xl border border-border bg-white p-4">
          {dataUrl ? (
            <img src={dataUrl} alt={`QR code for ${guestUrl}`} className="h-56 w-56" />
          ) : (
            <div className="flex h-56 w-56 items-center justify-center text-xs text-text-muted">
              Generating QR...
            </div>
          )}
        </div>

        <p className="w-full break-all rounded-md border border-border bg-subtle/50 px-3 py-2 font-mono text-xs text-text-secondary">
          {guestUrl}
        </p>

        <div className="flex flex-wrap justify-center gap-2 pt-2">
          <Button variant="outline" size="sm" onClick={handleCopy}>
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            Copy URL
          </Button>
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            Print
          </Button>
          <a href={`/m/${qr.token}`} target="_blank" rel="noreferrer">
            <Button size="sm">
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              Open Guest Menu
            </Button>
          </a>
        </div>
      </div>
    </Dialog>
  );
}
