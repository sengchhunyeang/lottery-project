import { Plus } from 'lucide-react';
import { Link } from '../lib/router';
import { useStore } from '../context/StoreContext';
import type { Product } from '../types';
import {
  formatDualMoney,
  getStockHealth,
  getStockHealthLabel,
} from '../utils/commerce';
import { ImageWithFallback } from './ImageWithFallback';

interface ProductCardProps {
  product: Product;
  categoryName: string;
}

export function ProductCard({ product, categoryName }: ProductCardProps) {
  const { addToCart, settings } = useStore();
  const stockHealth = getStockHealth(product);
  const { primary, secondary } = formatDualMoney(
    product.priceKhr,
    settings.currency,
    settings.exchangeRate
  );

  const stockTextClass =
    stockHealth === 'out_of_stock'
      ? 'text-[#B91C1C]'
      : stockHealth === 'low_stock'
      ? 'text-[#B45309]'
      : 'text-[#15803D]';

  return (
    <article className="group flex flex-col bg-white border border-[#E6E2D8] rounded-xl overflow-hidden transition-transform duration-150 hover:-translate-y-0.5">
      <Link to={`/products/${product.id}`} className="block aspect-[4/3] bg-[#F3F1EC] overflow-hidden">
        <ImageWithFallback
          src={product.imageUrl}
          alt={product.name}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </Link>

      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs text-[#78716C]">
            <span>{categoryName}</span>
            <span aria-hidden="true">·</span>
            <span className={stockTextClass}>
              {getStockHealthLabel(stockHealth)}
              {product.stock > 0 ? ` (${product.stock})` : ''}
            </span>
          </div>

          <Link
            to={`/products/${product.id}`}
            className="block text-base font-semibold text-[#1C1917] hover:text-[#B4401E] transition-colors leading-snug"
          >
            {product.name}
          </Link>

          <p className="text-xs text-[#78716C]">{product.unit}</p>
        </div>

        <div className="flex items-end justify-between gap-3 pt-2 border-t border-[#F0ECE2]">
          <div>
            <p className="text-base font-bold tabular-nums text-[#1C1917]">
              {primary}
            </p>
            <p className="text-xs font-mono tabular-nums text-[#78716C]">{secondary}</p>
          </div>

          <button
            type="button"
            disabled={stockHealth === 'out_of_stock'}
            onClick={() => addToCart(product.id, 1)}
            aria-label={`បញ្ចូល ${product.name} ក្នុងរទេះ`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 bg-[#1C1917] text-white hover:bg-[#B4401E] disabled:bg-[#E6E2D8] disabled:text-[#78716C] disabled:cursor-not-allowed"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{stockHealth === 'out_of_stock' ? 'អស់ស្តុក' : 'បន្ថែម'}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
