import { useEffect, useState } from 'react';
import { Button, Dialog, Input } from '../../../components/ui/index.js';
import { formatCurrency } from '../../../utils/formatters.js';
import { FoodTypeBadge } from '../../menu/components/FoodTypeBadge.jsx';

/**
 * Modal for selecting product variant, add-ons, quantity, and item notes before adding to cart.
 */
export function ItemOptionsModal({ product, globalAddons = [], open, onClose, onConfirm }) {
  const [selectedVariantId, setSelectedVariantId] = useState('');
  const [selectedAddonIds, setSelectedAddonIds] = useState([]);
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!open || !product) return;
    const defaultVariant =
      product.variants?.find((v) => v.isDefault) || product.variants?.[0] || null;
    setSelectedVariantId(defaultVariant?.id || '');
    setSelectedAddonIds([]);
    setQuantity(1);
    setNotes('');
  }, [open, product]);

  if (!product) return null;

  const productAddons = product.addons || [];
  const allAddons = [...productAddons, ...globalAddons];
  const selectedVariant = product.variants?.find((v) => v.id === selectedVariantId) || null;
  const baseUnitPrice = Number(selectedVariant ? selectedVariant.price : product.basePrice);
  const addonsUnitPrice = allAddons
    .filter((a) => selectedAddonIds.includes(a.id))
    .reduce((sum, a) => sum + Number(a.price), 0);
  const lineEstimate = (baseUnitPrice + addonsUnitPrice) * quantity;

  const toggleAddon = (addonId) => {
    setSelectedAddonIds((prev) =>
      prev.includes(addonId) ? prev.filter((id) => id !== addonId) : [...prev, addonId]
    );
  };

  const handleConfirm = () => {
    const selectedAddons = allAddons.filter((a) => selectedAddonIds.includes(a.id));
    onConfirm({
      productId: product.id,
      productName: product.name,
      variantId: selectedVariant?.id || null,
      variantName: selectedVariant?.name || null,
      addonIds: selectedAddonIds,
      addonNames: selectedAddons.map((a) => a.name),
      unitPriceEstimate: baseUnitPrice + addonsUnitPrice,
      quantity,
      notes: notes.trim(),
    });
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={product.name}
      description={product.description || 'Customize portion, add-ons, and kitchen instructions.'}
    >
      <div className="space-y-5">
        {product.variants?.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-text-primary">Select Variant</h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {product.variants.map((variant) => (
                <label
                  key={variant.id}
                  className="flex items-center justify-between rounded-md border border-border bg-surface px-3 py-2.5 text-sm cursor-pointer hover:bg-subtle/60"
                >
                  <span className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="variant"
                      value={variant.id}
                      checked={selectedVariantId === variant.id}
                      onChange={() => setSelectedVariantId(variant.id)}
                      className="text-brand"
                    />
                    <span className="font-medium text-text-primary">{variant.name}</span>
                  </span>
                  <span className="text-text-secondary">{formatCurrency(variant.price)}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        {allAddons.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-text-primary">Add-ons</h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {allAddons.map((addon) => (
                <label
                  key={addon.id}
                  className="flex items-center justify-between rounded-md border border-border bg-surface px-3 py-2 text-sm cursor-pointer hover:bg-subtle/60"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <input
                      type="checkbox"
                      checked={selectedAddonIds.includes(addon.id)}
                      onChange={() => toggleAddon(addon.id)}
                      className="h-4 w-4 rounded border-border text-brand"
                    />
                    <FoodTypeBadge foodType={addon.foodType} showLabel={false} />
                    <span className="truncate text-text-primary">{addon.name}</span>
                  </span>
                  <span className="ml-2 shrink-0 text-xs text-text-secondary">
                    +{formatCurrency(addon.price)}
                  </span>
                </label>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Quantity"
            type="number"
            min={1}
            max={100}
            value={quantity}
            onChange={(e) => setQuantity(Math.max(1, Math.min(100, Number(e.target.value) || 1)))}
          />
          <Input
            label="Kitchen Notes (Optional)"
            placeholder="Less sugar, extra hot"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        <div className="flex items-center justify-between border-t border-border pt-4">
          <div>
            <p className="text-xs text-text-secondary">Estimated subtotal (excl. GST)</p>
            <p className="text-base font-semibold text-text-primary">
              {formatCurrency(lineEstimate)}
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={handleConfirm}>Add to Order</Button>
          </div>
        </div>
      </div>
    </Dialog>
  );
}
