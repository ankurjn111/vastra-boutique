import React, { useEffect, useMemo, useState } from 'react';
import CartDrawer from './components/CartDrawer.jsx';
import CheckoutModal from './components/CheckoutModal.jsx';
import CategorySection from './components/CategorySection.jsx';
import Header from './components/Header.jsx';
import HeroSection from './components/HeroSection.jsx';
import ProductCollection from './components/ProductCollection.jsx';
import SiteFooter from './components/SiteFooter.jsx';
import StorySection from './components/StorySection.jsx';
import useCart from './hooks/useCart.js';
import useProducts from './hooks/useProducts.js';
import formatPrice from './utils/formatPrice.js';

const WHATSAPP_NUMBER = import.meta.env.VITE_WHATSAPP_NUMBER || '';

function App() {
  const { products, loading, loadError, loadProducts } = useProducts();
  const { cart, cartCount, cartTotal, addToCart, updateQuantity, removeItem, clearCart } = useCart();
  const [activeCategory, setActiveCategory] = useState('All pieces');
  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedSizes, setSelectedSizes] = useState({});
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [bagToast, setBagToast] = useState(null);
  const [flyingItem, setFlyingItem] = useState(null);

  useEffect(() => {
    if (!bagToast) return undefined;
    const timer = window.setTimeout(() => setBagToast(null), 3600);
    return () => window.clearTimeout(timer);
  }, [bagToast]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => setNotice(''), 2800);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const categories = useMemo(
    () => ['All pieces', ...new Set(products.map((product) => product.category).filter(Boolean))],
    [products],
  );

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return products.filter((product) => {
      const inCategory = activeCategory === 'All pieces' || product.category === activeCategory;
      const matchesSearch =
        !query ||
        [product.name, product.category, product.description, product.fabric]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(query));
      return inCategory && matchesSearch;
    });
  }, [products, activeCategory, search]);


  return (
    <>
      <Header
        cartCount={cartCount}
        search={search}
        searchOpen={searchOpen}
        mobileMenuOpen={mobileMenuOpen}
        onSearchChange={setSearch}
        onOpenCart={() => setCartOpen(true)}
        onToggleSearch={() => setSearchOpen(true)}
        onCloseSearch={() => { setSearchOpen(false); setSearch(''); }}
        onToggleMobileMenu={() => setMobileMenuOpen((open) => !open)}
        onCloseMobileMenu={() => setMobileMenuOpen(false)}
      />
      <main>
        <HeroSection />
        <CategorySection onShowAllPieces={() => setActiveCategory('All pieces')} />
        <ProductCollection
          products={products}
          filteredProducts={filteredProducts}
          categories={categories}
          activeCategory={activeCategory}
          loading={loading}
          loadError={loadError}
          selectedSizes={selectedSizes}
          onCategoryChange={setActiveCategory}
          onSelectSize={(productId, size) => setSelectedSizes((sizes) => ({ ...sizes, [productId]: size }))}
          onAddToCart={(product, size, imageElement) => {
            const added = addToCart(product, size, setNotice);
            if (!added) { setBagToast(null); return false; }
            setBagToast({ name: product.name });
            const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            if (!reducedMotion && imageElement) {
              const source = imageElement.querySelector('img');
              const sourceRect = source?.getBoundingClientRect();
              const bag = document.querySelector('.bag-button__icon');
              const bagRect = bag?.getBoundingClientRect();
              if (sourceRect) {
                const targetX = bagRect ? bagRect.left + bagRect.width / 2 : window.innerWidth - 34;
                const targetY = bagRect ? bagRect.top + bagRect.height / 2 : 28;
                setFlyingItem({
                  id: product._id + '-' + Date.now(),
                  image: source?.currentSrc || product.images?.[0] || '',
                  left: sourceRect.left, top: sourceRect.top,
                  width: sourceRect.width, height: sourceRect.height,
                  dx: targetX - (sourceRect.left + sourceRect.width / 2),
                  dy: targetY - (sourceRect.top + sourceRect.height / 2),
                });
              }
            }
            return true;
          }}
          onNotice={setNotice}
          onRetry={loadProducts}
          onShowAllPieces={() => { setActiveCategory('All pieces'); setSearch(''); }}
        />
        <StorySection />
      </main>
      <SiteFooter />
      {cartOpen && (
        <CartDrawer
          cart={cart}
          cartCount={cartCount}
          cartTotal={cartTotal}
          onClose={() => setCartOpen(false)}
          onBrowseCollection={() => {
            setCartOpen(false);
            document.getElementById('collection')?.scrollIntoView({ behavior: 'smooth' });
          }}
          onRemoveItem={removeItem}
          onUpdateQuantity={updateQuantity}
          onStartOrder={() => { setCartOpen(false); setCheckoutOpen(true); }}
        />
      )}
      {checkoutOpen && (
        <CheckoutModal
          cart={cart}
          cartTotal={cartTotal}
          onClose={() => setCheckoutOpen(false)}
          onOrderPlaced={clearCart}
          onNotice={setNotice}
        />
      )}
      {flyingItem && (
        <img key={flyingItem.id} className="cart-flight" src={flyingItem.image} alt="" aria-hidden="true"
          onAnimationEnd={() => setFlyingItem(null)}
          style={{
            left: flyingItem.left, top: flyingItem.top, width: flyingItem.width, height: flyingItem.height,
            '--flight-x': flyingItem.dx + 'px', '--flight-y': flyingItem.dy + 'px',
          }}
        />
      )}
      {bagToast ? (
        <div className="toast toast--cart" role="status">
          <span className="toast__check">✓</span>
          <span className="toast__message"><strong>{bagToast.name}</strong> added to bag</span>
          <button type="button" className="toast__view" onClick={() => { setBagToast(null); setCartOpen(true); }}>View bag</button>
          <button type="button" className="toast__close" aria-label="Dismiss notification" onClick={() => setBagToast(null)}>×</button>
        </div>
      ) : notice ? <div className="toast toast--error" role="alert">{notice}</div> : null}
    </>
  );
}

export default App;
