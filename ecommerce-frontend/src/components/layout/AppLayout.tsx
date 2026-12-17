import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Autocomplete, Button, Dialog, Drawer, IconButton, InputAdornment, TextField,
  Tooltip, useMediaQuery,
} from '@mui/material';
import DashboardIcon from '@mui/icons-material/DashboardOutlined';
import ProductsIcon from '@mui/icons-material/Inventory2Outlined';
import StoreIcon from '@mui/icons-material/StorefrontOutlined';
import CartIcon from '@mui/icons-material/ShoppingCartOutlined';
import CheckoutIcon from '@mui/icons-material/PointOfSaleOutlined';
import OrdersIcon from '@mui/icons-material/ReceiptLongOutlined';
import MenuIcon from '@mui/icons-material/Menu';
import CloseIcon from '@mui/icons-material/Close';
import SearchIcon from '@mui/icons-material/Search';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import DnsIcon from '@mui/icons-material/DnsOutlined';
import { API_BASE_URL } from '../../api/client';
import { useCart } from '../../state/CartContext';
import { formatCurrency } from '../../utils/format';

const pages = [
  { group: 'Operations', label: 'Dashboard', path: '/', icon: DashboardIcon },
  { group: 'Operations', label: 'Products', path: '/products/manage', icon: ProductsIcon },
  { group: 'Operations', label: 'Orders', path: '/orders', icon: OrdersIcon },
  { group: 'Storefront', label: 'Product catalogue', path: '/catalogue', icon: StoreIcon },
  { group: 'Storefront', label: 'Shopping cart', path: '/cart', icon: CartIcon },
  { group: 'Storefront', label: 'Checkout', path: '/checkout', icon: CheckoutIcon },
];

export function AppLayout({ children }: { children: ReactNode }) {
  const desktop = useMediaQuery('(min-width: 1024px)');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { totalQuantity, subtotal } = useCart();
  const compact = desktop && collapsed;
  const current = pages.find(p => p.path === pathname || (p.path === '/orders' && pathname.startsWith('/orders/'))) ?? pages[0];
  const detail = pathname.startsWith('/orders/');
  const title = detail ? 'Order details' : current.label;

  useEffect(() => {
    document.title = title + ' | CommerceOps';
    window.scrollTo(0, 0);
    setMobileOpen(false);
  }, [pathname, title]);

  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (!document.querySelector('[role="dialog"]')) {
          setMobileOpen(false);
          setSearchOpen(true);
        }
      }
    };
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, []);

  const nav = (
    <nav className="site-nav" aria-label="Primary navigation">
      <div className="brand-row">
        <Link className="brand" to="/" aria-label="CommerceOps home" onClick={() => setMobileOpen(false)}>
          <img src="/favicon.svg" alt="" width="34" height="34" />
          {!compact && <span>Commerce<span>Ops</span></span>}
        </Link>
        {!desktop && <IconButton color="inherit" aria-label="Close menu" onClick={() => setMobileOpen(false)}><CloseIcon /></IconButton>}
      </div>
      <div className="nav-sections">
        {['Operations', 'Storefront'].map(group => (
          <section key={group} aria-label={group}>
            {!compact && <div className="nav-title">{group}</div>}
            {pages.filter(page => page.group === group).map(({ path, label, icon: Icon }) => (
              <Tooltip key={path} title={compact ? label : ''} placement="right">
                <Link className="nav-item" to={path} aria-label={label}
                  aria-current={current.path === path ? (detail ? 'location' : 'page') : undefined}
                  onClick={() => setMobileOpen(false)}>
                  <Icon fontSize="small" />
                  {!compact && label}
                  {!compact && path === '/cart' && totalQuantity > 0 && <b>{totalQuantity}</b>}
                </Link>
              </Tooltip>
            ))}
          </section>
        ))}
      </div>
      <Tooltip title={compact ? API_BASE_URL : ''} placement="right">
        <div className="api-address" tabIndex={compact ? 0 : undefined}>
          <span><DnsIcon fontSize="small" />{!compact && 'Backend API'}</span>
          {!compact && <code>{API_BASE_URL}</code>}
        </div>
      </Tooltip>
    </nav>
  );

  return (
    <div className={compact ? 'workspace compact' : 'workspace'}>
      <a href="#content" className="skip-link">Skip to content</a>
      {desktop ? nav : (
        <Drawer open={mobileOpen} onClose={() => setMobileOpen(false)}>{nav}</Drawer>
      )}
      <div className="work-area">
        <header className="workspace-top">
          <IconButton aria-label={desktop ? (compact ? 'Expand navigation' : 'Collapse navigation') : 'Open navigation menu'}
            aria-expanded={desktop ? !compact : mobileOpen}
            onClick={() => desktop ? setCollapsed(!collapsed) : setMobileOpen(true)}>
            <MenuIcon fontSize="small" />
          </IconButton>
          <div className="crumbs">
            <span>{current.group}</span><ChevronRightIcon fontSize="small" />
            {detail && <><Link to="/orders">Orders</Link><ChevronRightIcon fontSize="small" /></>}
            <strong>{title}</strong>
          </div>
          <button className="page-search" aria-label="Find a page" aria-keyshortcuts="Control+k Meta+k" onClick={() => setSearchOpen(true)}>
            <SearchIcon fontSize="small" /><span>Find a page</span><kbd>Ctrl K</kbd>
          </button>
          <span className="toolbar-rule" />
          <Button component={Link} to="/cart" className="top-cart" color="inherit"
            aria-label={`Cart, ${totalQuantity} items`} startIcon={<CartIcon />}>
            <span>{totalQuantity ? formatCurrency(subtotal) : 'Cart'}</span><b>{totalQuantity}</b>
          </Button>
        </header>
        <main id="content" tabIndex={-1}>{children}</main>
      </div>
      <Dialog open={searchOpen} onClose={() => setSearchOpen(false)} fullWidth maxWidth="xs"
        aria-label="Find a page" sx={{ '& .MuiDialog-container': { alignItems: 'flex-start', pt: '9vh' } }}>
        <Autocomplete options={pages} autoHighlight openOnFocus disablePortal
          noOptionsText="No matching pages"
          sx={{ p: 1.5, '& .MuiAutocomplete-popper': { position: 'static !important', transform: 'none !important', width: '100% !important' },
            '& .MuiAutocomplete-paper': { boxShadow: 'none' } }}
          groupBy={option => option.group}
          onChange={(_, page) => {
            if (page) {
              setSearchOpen(false);
              navigate(page.path);
            }
          }}
          renderInput={params => (
            <TextField {...params} autoFocus placeholder="Find a page" slotProps={{
              htmlInput: { ...params.inputProps, 'aria-label': 'Page name' },
              input: { ...params.InputProps, startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment> },
            }} />
          )}
        />
      </Dialog>
    </div>
  );
}
