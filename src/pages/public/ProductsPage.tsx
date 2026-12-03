import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { PublicLayout } from '../../components/PublicLayout';
import { ProductCard } from '../../components/ProductCard';

type SortOption = 'featured' | 'price_asc' | 'price_desc' | 'stock_desc';

export function ProductsPage() {
  const { products, categories } = useStore();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (!p.active) return false;
      if (selectedCategory !== 'all' && p.categoryId !== selectedCategory) return false;
      if (q) {
        const hay = `${p.name} ${p.sku} ${p.description} ${categoryMap.get(p.categoryId) ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'price_asc':
          return a.priceKhr - b.priceKhr;
        case 'price_desc':
          return b.priceKhr - a.priceKhr;
        case 'stock_desc':
          return b.stock - a.stock;
        default:
          return Number(b.featured) - Number(a.featured);
      }
    });
  }, [products, selectedCategory, searchQuery, sortBy, categoryMap]);

  return (
    <PublicLayout>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
        <div className="space-y-2 pb-8 border-b border-line">
          <p className="text-xs font-medium text-muted">បញ្ជីផលិតផលទាំងអស់</p>
          <h1 className="text-3xl font-bold text-ink">បញ្ជីចាបហួយ និងឈុតពិសេស</h1>
          <p className="text-sm text-ink-2">
            ជ្រើសរើសមុខម្ហូបដែលលោកអ្នកចូលចិត្ត ពិនិត្យតម្លៃ និងចំនួនស្តុកដែលនៅសល់ក្នុងពេលជាក់ស្ដែង។
          </p>
        </div>

        {/* Filter & Search Toolbar */}
        <div className="py-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div
            role="tablist"
            aria-label="តម្រងប្រភេទចាបហួយ"
            className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 p-1 bg-hover rounded-lg w-fit max-w-full"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategory === 'all'}
              onClick={() => setSelectedCategory('all')}
              className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                selectedCategory === 'all'
                  ? 'bg-white text-ink shadow-xs'
                  : 'text-ink-2 hover:text-ink'
              }`}
            >
              ទាំងអស់
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={selectedCategory === cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  selectedCategory === cat.id
                    ? 'bg-white text-ink shadow-xs'
                    : 'text-ink-2 hover:text-ink'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1 sm:w-64">
              <Search
                className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <label htmlFor="product-search" className="sr-only">
                ស្វែងរកផលិតផល
              </label>
              <input
                id="product-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ស្វែងរក ចាបអាំង, ចាបចៀន..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-line rounded-lg focus:outline-none focus:border-brand"
              />
            </div>

            <label htmlFor="product-sort" className="sr-only">
              តម្រៀបតាម
            </label>
            <select
              id="product-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="px-3 py-2 text-sm bg-white border border-line rounded-lg focus:outline-none focus:border-brand"
            >
              <option value="featured">តម្រៀប៖ ពេញនិយម</option>
              <option value="price_asc">តម្លៃ៖ ទាប ទៅ ខ្ពស់</option>
              <option value="price_desc">តម្លៃ៖ ខ្ពស់ ទៅ ទាប</option>
              <option value="stock_desc">ស្តុក៖ ច្រើន ទៅ តិច</option>
            </select>
          </div>
        </div>

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="bg-white border border-line rounded-xl p-12 text-center space-y-3">
            <p className="text-base font-semibold text-ink">មិនមានផលិតផលត្រូវនឹងការស្វែងរកទេ</p>
            <p className="text-sm text-ink-2">
              សូមសាកល្បងពាក្យគន្លឹះផ្សេង ឬជ្រើសរើសប្រភេទទាំងអស់ឡើងវិញ។
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all');
                setSearchQuery('');
              }}
              className="px-4 py-2 text-sm font-medium text-white bg-ink rounded-lg hover:bg-brand hover:text-ink transition-colors"
            >
              បង្ហាញផលិតផលទាំងអស់
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                categoryName={categoryMap.get(product.categoryId) ?? 'ទូទៅ'}
              />
            ))}
          </div>
        )}
      </section>
    </PublicLayout>
  );
}
