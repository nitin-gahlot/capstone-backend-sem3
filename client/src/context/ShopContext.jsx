import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { cartApi, wishlistApi } from '../services/api';
import { useAuth } from './AuthContext';

// Cart and wishlist state for the logged-in customer. Both live in MongoDB; this is just a cache.
const ShopContext = createContext(null);

const EMPTY_CART = { items: [], itemCount: 0, totals: { itemsTotal: 0, shippingFee: 0, tax: 0, totalAmount: 0 } };

export function ShopProvider({ children }) {
  const { isCustomer } = useAuth();
  const [cart, setCart] = useState(EMPTY_CART);
  const [cartLoading, setCartLoading] = useState(false);
  const [wishlist, setWishlist] = useState([]);

  const refreshCart = useCallback(async () => {
    if (!isCustomer) return;
    setCartLoading(true);
    try {
      const res = await cartApi.get();
      setCart(res.data);
      if (res.data.removedCount) toast(`${res.data.removedCount} unavailable item(s) were removed from your cart`);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setCartLoading(false);
    }
  }, [isCustomer]);

  const refreshWishlist = useCallback(async () => {
    if (!isCustomer) return;
    try {
      setWishlist((await wishlistApi.get()).data);
    } catch {
      /* non-critical */
    }
  }, [isCustomer]);

  useEffect(() => {
    if (isCustomer) {
      refreshCart();
      refreshWishlist();
    } else {
      setCart(EMPTY_CART);
      setWishlist([]);
    }
  }, [isCustomer, refreshCart, refreshWishlist]);

  // Each mutation returns the fresh cart from the server; errors are re-thrown for the caller to show.
  const addToCart = useCallback(async (productId, quantity = 1, options = {}) => {
    const res = await cartApi.add({ productId, quantity, options });
    setCart(res.data);
    return res;
  }, []);
  const updateQuantity = useCallback(async (itemId, quantity) => setCart((await cartApi.update(itemId, quantity)).data), []);
  const removeItem = useCallback(async (itemId) => setCart((await cartApi.remove(itemId)).data), []);
  const clearCart = useCallback(async () => setCart((await cartApi.clear()).data), []);

  const wishlistIds = useMemo(() => new Set(wishlist.map((p) => p._id)), [wishlist]);
  const toggleWishlist = useCallback(
    async (productId) => {
      const saved = wishlistIds.has(productId);
      const res = saved ? await wishlistApi.remove(productId) : await wishlistApi.add(productId);
      setWishlist(res.data);
      toast.success(saved ? 'Removed from wishlist' : 'Saved to wishlist');
    },
    [wishlistIds]
  );

  const value = useMemo(
    () => ({
      cart,
      cartLoading,
      refreshCart,
      addToCart,
      updateQuantity,
      removeItem,
      clearCart,
      setCart,
      wishlist,
      wishlistIds,
      toggleWishlist,
      refreshWishlist,
    }),
    [cart, cartLoading, refreshCart, addToCart, updateQuantity, removeItem, clearCart, wishlist, wishlistIds, toggleWishlist, refreshWishlist]
  );

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export const useShop = () => useContext(ShopContext);
