import React, { useState, useEffect, useMemo } from 'react';
import { 
  Search, 
  ShoppingCart, 
  Menu, 
  Star, 
  MapPin, 
  Plus, 
  Minus, 
  Trash2, 
  CheckCircle,
  Loader2,
  AlertCircle,
  LogOut,
  Package,
  ChevronRight
} from 'lucide-react';

// --- Configuration ---
const API_BASE_URL = 'http://localhost:5000/api';

// --- Helper Components ---
const StarRating = ({ rating, reviews }) => (
  <div className="flex items-center space-x-1 text-sm">
    <div className="flex text-yellow-500">
      {[...Array(5)].map((_, i) => (
        <Star key={i} size={16} fill={i < Math.floor(rating) ? "currentColor" : "none"} />
      ))}
    </div>
    <span className="text-blue-600 hover:text-orange-700 cursor-pointer">{reviews?.toLocaleString() || 0}</span>
  </div>
);

export default function App() {
  // --- State ---
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user')));
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [orders, setOrders] = useState([]);
  const [view, setView] = useState('home'); 
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [authMode, setAuthMode] = useState('login');
  const [authData, setAuthData] = useState({ name: '', email: '', password: '' });
  const [showNotification, setShowNotification] = useState(null); // { type: 'cart' | 'order', message: string }
  const [error, setError] = useState(null);

  // --- Initialize ---
  useEffect(() => {
    const init = async () => {
      await fetchProducts();
      if (user) {
        await fetchCart(user.id);
        await fetchOrders(user.id);
      }
      setLoading(false);
    };
    init();
  }, []);

  // --- API Calls ---

  const fetchProducts = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/products`);
      const data = await res.json();
      setProducts(data);
    } catch (err) {
      setError("Failed to connect to backend server.");
    }
  };

  const fetchCart = async (userId) => {
    try {
      const res = await fetch(`${API_BASE_URL}/cart`, {
        headers: { 'user-id': userId }
      });
      const data = await res.json();
      if (res.ok) setCart(data);
    } catch (err) { console.error("Cart fetch error:", err); }
  };

  const fetchOrders = async (userId) => {
    try {
      const res = await fetch(`${API_BASE_URL}/orders`, {
        headers: { 'user-id': userId }
      });
      const data = await res.json();
      if (res.ok) setOrders(data);
    } catch (err) { console.error("Orders fetch error:", err); }
  };

  const handleAuth = async (e) => {
    e.preventDefault();
    setError(null);
    const endpoint = authMode === 'login' ? '/auth/login' : '/auth/signup';
    
    try {
      const res = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(authData)
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.message || 'Authentication failed');

      localStorage.setItem('user', JSON.stringify(data.user));
      setUser(data.user);
      fetchCart(data.user.id);
      fetchOrders(data.user.id);
      setView('home');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('user');
    setUser(null);
    setCart([]);
    setOrders([]);
    setView('home');
  };

  const updateCart = async (productId, quantity) => {
    if (!user) {
      setView('auth');
      return;
    }

    try {
      const res = await fetch(`${API_BASE_URL}/cart`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'user-id': user.id
        },
        body: JSON.stringify({ productId, quantity })
      });
      const data = await res.json();
      if (res.ok) {
        setCart(data);
        if (quantity > 0) {
          setShowNotification({ type: 'cart', message: 'Added to your cart!' });
          setTimeout(() => setShowNotification(null), 2000);
        }
      }
    } catch (err) {
      console.error("Cart update error:", err);
    }
  };

  const handlePurchase = async () => {
    if (!user || cart.length === 0) return;

    try {
      const res = await fetch(`${API_BASE_URL}/orders`, {
        method: 'POST',
        headers: { 'user-id': user.id }
      });
      const data = await res.json();
      
      if (res.ok) {
        setOrders(data.orders);
        setCart([]); // Backend clears cart, so we clear local
        setShowNotification({ type: 'order', message: 'Order placed successfully!' });
        setView('orders');
        setTimeout(() => setShowNotification(null), 4000);
      } else {
        setError(data.message);
      }
    } catch (err) {
      setError("Purchase failed. Try again.");
    }
  };

  // --- Logic ---
  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const matchesSearch = p.title.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = activeCategory === 'All' || p.category === activeCategory;
      return matchesSearch && matchesCategory;
    });
  }, [searchQuery, activeCategory, products]);

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const cartSubtotal = cart.reduce((acc, item) => acc + (item.productId?.price * item.quantity || 0), 0);

  // --- Renderers ---

  const renderNavbar = () => (
    <nav className="bg-[#131921] text-white sticky top-0 z-50 shadow-md">
      <div className="max-w-[1500px] mx-auto flex items-center p-2 gap-4">
        <div onClick={() => setView('home')} className="p-2 border border-transparent hover:border-white cursor-pointer transition-all">
          <img src="https://pngimg.com/uploads/amazon/amazon_PNG11.png" alt="Amazon" className="h-7 mt-2" />
        </div>

        <div className="hidden lg:flex items-center p-2 border border-transparent hover:border-white cursor-pointer text-xs">
          <MapPin size={18} className="mt-2 mr-1" />
          <div>
            <p className="text-gray-400 text-[10px]">Deliver to</p>
            <p className="font-bold">{user ? user.name : 'Guest'}</p>
          </div>
        </div>

        <div className="flex flex-grow h-10 rounded-md overflow-hidden bg-white">
          <input 
            type="text" 
            placeholder="Search Amazon Clone"
            className="flex-grow px-3 text-black outline-none"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <button className="bg-[#febd69] hover:bg-[#f3a847] p-2 px-4 text-black transition-colors">
            <Search size={22} />
          </button>
        </div>

        <div className="flex items-center gap-1">
          <div className="hidden md:block group relative p-2 border border-transparent hover:border-white cursor-pointer">
            <p className="text-xs">Hello, {user ? user.name : 'sign in'}</p>
            <p className="font-bold text-sm flex items-center">Account & Lists</p>
            {user && (
              <div className="absolute top-full right-0 mt-1 bg-white text-black p-4 shadow-xl border rounded hidden group-hover:block w-48 animate-in fade-in slide-in-from-top-2">
                <button onClick={() => setView('orders')} className="w-full text-left mb-3 hover:text-orange-600 text-sm">Your Orders</button>
                <div className="border-t pt-2">
                   <button onClick={handleLogout} className="w-full flex items-center justify-between text-sm font-bold text-red-600">Sign Out <LogOut size={14}/></button>
                </div>
              </div>
            )}
          </div>

          <div onClick={() => setView('orders')} className="hidden lg:block p-2 border border-transparent hover:border-white cursor-pointer">
            <p className="text-xs">Returns</p>
            <p className="font-bold text-sm">& Orders</p>
          </div>

          <div 
            onClick={() => setView('cart')}
            className="flex items-end p-2 border border-transparent hover:border-white cursor-pointer relative transition-all"
          >
            <ShoppingCart size={32} />
            <span className="absolute left-6 top-1 bg-orange-500 text-black font-bold text-xs rounded-full h-5 w-5 flex items-center justify-center">
              {cartCount}
            </span>
            <span className="font-bold text-sm hidden sm:inline ml-1">Cart</span>
          </div>
        </div>
      </div>
    </nav>
  );

  const renderHome = () => (
    <div className="bg-gray-200 min-h-screen pb-10">
      <div className="relative">
        <div className="absolute w-full h-[300px] bg-gradient-to-t from-gray-200 to-transparent z-10 bottom-0" />
        <img 
          src="https://m.media-amazon.com/images/I/71Ie3JXGfVL._SX3000_.jpg" 
          alt="Hero" 
          className="w-full h-[450px] object-cover"
        />
      </div>

      <div className="max-w-[1500px] mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 px-4 -mt-48 relative z-20">
        {filteredProducts.map(product => (
          <div key={product._id} className="bg-white p-5 flex flex-col group shadow-sm hover:shadow-lg transition-all">
            <h2 className="text-lg font-bold mb-2 line-clamp-2 min-h-[3.5rem]">{product.title}</h2>
            <div className="h-48 flex items-center justify-center mb-4 p-4">
              <img src={product.image} alt={product.title} className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform" />
            </div>
            <div className="mt-auto">
              <StarRating rating={product.rating} reviews={product.reviews} />
              <div className="flex items-start mt-2">
                <span className="text-sm mt-1">$</span>
                <span className="text-2xl font-bold">{Math.floor(product.price)}</span>
                <span className="text-sm mt-1">{(product.price % 1).toFixed(2).substring(2)}</span>
              </div>
              <button 
                onClick={() => updateCart(product._id, 1)}
                className="w-full mt-4 bg-[#ffd814] hover:bg-[#f7ca00] py-2 rounded-full text-sm font-medium border border-[#fcd200] shadow-sm active:scale-95 transition-all"
              >
                Add to Cart
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderCart = () => (
    <div className="bg-gray-200 min-h-screen p-4 md:p-8">
      <div className="max-w-[1200px] mx-auto flex flex-col lg:flex-row gap-6">
        <div className="flex-grow bg-white p-6 rounded shadow-sm">
          <h1 className="text-3xl font-medium border-b pb-4">Shopping Cart</h1>
          {cart.length === 0 ? (
            <div className="py-20 text-center">
              <h2 className="text-xl mb-4 text-gray-600">Your Amazon Cart is empty.</h2>
              <button onClick={() => setView('home')} className="bg-[#ffd814] px-6 py-2 rounded-lg text-sm border font-medium">Shop Now</button>
            </div>
          ) : (
            <div className="mt-4">
              {cart.map(item => (
                <div key={item._id} className="flex py-6 border-b gap-4 flex-col sm:row items-center sm:items-start">
                  <img src={item.productId?.image} alt={item.productId?.title} className="w-44 h-44 object-contain" />
                  <div className="flex-grow">
                    <div className="flex justify-between items-start">
                      <h3 className="text-lg font-medium pr-4">{item.productId?.title}</h3>
                      <p className="font-bold text-xl">${item.productId?.price?.toFixed(2)}</p>
                    </div>
                    <p className="text-green-700 text-xs font-bold my-1">In Stock</p>
                    <div className="flex items-center gap-4 mt-6">
                      <div className="flex items-center border rounded shadow-sm overflow-hidden">
                        <button onClick={() => updateCart(item.productId?._id, item.quantity - 1)} className="px-3 py-1 bg-gray-100 hover:bg-gray-200 border-r"><Minus size={14} /></button>
                        <span className="px-5 text-sm font-bold">{item.quantity}</span>
                        <button onClick={() => updateCart(item.productId?._id, item.quantity + 1)} className="px-3 py-1 bg-gray-100 hover:bg-gray-200 border-l"><Plus size={14} /></button>
                      </div>
                      <button onClick={() => updateCart(item.productId?._id, 0)} className="text-blue-600 hover:underline text-sm flex items-center gap-1 border-l pl-4">
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
              <div className="text-right mt-4 text-xl">
                Subtotal ({cartCount} items): <span className="font-bold">${cartSubtotal.toFixed(2)}</span>
              </div>
            </div>
          )}
        </div>

        {cart.length > 0 && (
          <div className="w-full lg:w-80 bg-white p-6 rounded shadow-sm h-fit sticky top-24">
            <div className="flex items-center gap-2 mb-4 text-green-700 font-medium text-sm">
              <CheckCircle size={18} /> Your order qualifies for FREE Shipping.
            </div>
            <p className="text-xl">Subtotal: <span className="font-bold">${cartSubtotal.toFixed(2)}</span></p>
            <button 
              onClick={handlePurchase}
              className="w-full bg-[#ffd814] hover:bg-[#f7ca00] py-2 rounded-lg mt-6 font-medium shadow-sm border border-gray-400 active:bg-orange-400"
            >
              Proceed to Buy
            </button>
          </div>
        )}
      </div>
    </div>
  );

  const renderOrders = () => (
    <div className="bg-gray-200 min-h-screen p-8">
      <div className="max-w-[1000px] mx-auto">
        <h1 className="text-3xl font-medium mb-6">Your Orders</h1>
        {orders.length === 0 ? (
          <div className="bg-white p-10 text-center rounded shadow-sm">
            <Package size={48} className="mx-auto text-gray-300 mb-4" />
            <p className="text-gray-600">You haven't placed any orders yet.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {orders.slice().reverse().map((order, idx) => (
              <div key={idx} className="bg-white rounded-lg shadow-sm border overflow-hidden">
                <div className="bg-gray-100 p-4 border-b flex flex-wrap justify-between text-xs text-gray-600 uppercase font-medium">
                  <div className="flex gap-8">
                    <div>
                      <p>Order Placed</p>
                      <p className="text-gray-900 mt-1">{new Date(order.orderDate).toLocaleDateString()}</p>
                    </div>
                    <div>
                      <p>Total</p>
                      <p className="text-gray-900 mt-1 font-bold">${order.totalAmount?.toFixed(2)}</p>
                    </div>
                    <div>
                      <p>Ship To</p>
                      <p className="text-blue-600 mt-1 hover:underline cursor-pointer">{user?.name}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p>Status: <span className="text-green-700 font-bold">{order.status}</span></p>
                  </div>
                </div>
                <div className="p-4 space-y-4">
                  {order.items.map((item, i) => (
                    <div key={i} className="flex gap-4 items-center">
                      <img src={item.image} alt={item.title} className="w-20 h-20 object-contain" />
                      <div className="flex-grow">
                        <p className="text-blue-600 hover:text-orange-700 font-medium line-clamp-1">{item.title}</p>
                        <p className="text-xs text-gray-500 mt-1">Quantity: {item.quantity}</p>
                        <button className="bg-[#ffd814] border px-4 py-1 rounded text-xs mt-2 font-medium">Buy it again</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  const renderAuth = () => (
    <div className="min-h-screen bg-white flex flex-col items-center pt-10 px-4">
      <img src="https://upload.wikimedia.org/wikipedia/commons/a/a9/Amazon_logo.svg" alt="Amazon" className="h-8 mb-8 cursor-pointer" onClick={() => setView('home')} />
      <div className="w-full max-w-sm border p-8 rounded shadow-sm">
        <h1 className="text-3xl font-normal mb-4">{authMode === 'login' ? 'Sign in' : 'Create account'}</h1>
        {error && <div className="bg-red-50 text-red-700 text-xs p-3 mb-4 rounded border border-red-200 flex items-center gap-2"><AlertCircle size={14}/> {error}</div>}
        <form className="space-y-4" onSubmit={handleAuth}>
          {authMode === 'signup' && (
            <div>
              <label className="text-sm font-bold block mb-1">Your name</label>
              <input type="text" className="w-full border p-2 rounded focus:ring-1 focus:ring-orange-400 outline-none" required onChange={e => setAuthData({...authData, name: e.target.value})} />
            </div>
          )}
          <div>
            <label className="text-sm font-bold block mb-1">Email</label>
            <input type="email" className="w-full border p-2 rounded focus:ring-1 focus:ring-orange-400 outline-none" required onChange={e => setAuthData({...authData, email: e.target.value})} />
          </div>
          <div>
            <label className="text-sm font-bold block mb-1">Password</label>
            <input type="password" placeholder="At least 6 characters" className="w-full border p-2 rounded focus:ring-1 focus:ring-orange-400 outline-none" required onChange={e => setAuthData({...authData, password: e.target.value})} />
          </div>
          <button className="w-full bg-[#ffd814] hover:bg-[#f7ca00] py-2 rounded shadow-sm border border-gray-400 mt-2 font-medium">Continue</button>
        </form>
        <div className="mt-8 border-t pt-4">
          <p className="text-sm text-gray-500 mb-2">{authMode === 'login' ? 'New to Amazon?' : 'Already have an account?'}</p>
          <button onClick={() => { setAuthMode(authMode === 'login' ? 'signup' : 'login'); setError(null); }} className="w-full bg-gray-100 hover:bg-gray-200 py-1 border rounded text-sm">
            {authMode === 'login' ? 'Create your Amazon account' : 'Sign in to your account'}
          </button>
        </div>
      </div>
    </div>
  );

  if (loading) return <div className="h-screen flex flex-col items-center justify-center bg-gray-50"><Loader2 className="animate-spin text-orange-500 mb-2" size={48} /><p className="text-gray-400">Connecting to MongoDB Store...</p></div>;

  return (
    <div className="font-sans text-[#0f1111] bg-gray-200 min-h-screen">
      {view !== 'auth' && renderNavbar()}
      
      <main className="min-h-[80vh]">
        {view === 'home' && renderHome()}
        {view === 'auth' && renderAuth()}
        {view === 'cart' && renderCart()}
        {view === 'orders' && renderOrders()}
      </main>

      {view !== 'auth' && (
        <footer className="bg-[#232f3e] text-white mt-20">
          <div className="bg-[#37475a] py-4 text-center cursor-pointer hover:bg-[#485769]" onClick={() => window.scrollTo(0, 0)}>Back to top</div>
          <div className="max-w-4xl mx-auto py-10 grid grid-cols-2 md:grid-cols-4 gap-8 px-4 text-sm text-gray-300">
            <div><h4 className="font-bold mb-3 text-white">Get to Know Us</h4><ul><li>Careers</li><li>Blog</li></ul></div>
            <div><h4 className="font-bold mb-3 text-white">Amazon Business</h4><ul><li>Sell on Amazon</li><li>Handmade</li></ul></div>
            <div><h4 className="font-bold mb-3 text-white">Payments</h4><ul><li>Amazon Card</li><li>Points</li></ul></div>
            <div><h4 className="font-bold mb-3 text-white">Let Us Help You</h4><ul><li>Your Account</li><li>Return Center</li></ul></div>
          </div>
          <div className="border-t border-gray-700 py-8 flex flex-col items-center text-[10px] text-gray-400">
            <img src="https://pngimg.com/uploads/amazon/amazon_PNG11.png" alt="Amazon" className="h-6 mb-4" />
            <p>User ID: {user?.id || 'Guest'} | Database: amazon_clone</p>
          </div>
        </footer>
      )}

      {showNotification && (
        <div className={`fixed bottom-10 left-1/2 -translate-x-1/2 ${showNotification.type === 'order' ? 'bg-blue-600' : 'bg-green-600'} text-white px-8 py-4 rounded-lg shadow-2xl flex items-center gap-3 z-[100] animate-in slide-in-from-bottom-10`}>
          {showNotification.type === 'order' ? <Package size={24} /> : <CheckCircle size={24} />}
          <div className="font-bold">{showNotification.message}</div>
        </div>
      )}
    </div>
  );
}