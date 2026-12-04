import { useState, type ReactNode } from 'react';
import { Link as RouterLink, useLocation } from 'react-router-dom';
import {
  AppBar,
  Badge,
  Box,
  Button,
  Chip,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
  Toolbar,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import ShoppingCartOutlinedIcon from '@mui/icons-material/ShoppingCartOutlined';
import PointOfSaleOutlinedIcon from '@mui/icons-material/PointOfSaleOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import MenuIcon from '@mui/icons-material/Menu';
import LayersOutlinedIcon from '@mui/icons-material/LayersOutlined';
import { useCart } from '../../state/CartContext';
import { formatCurrency } from '../../utils/format';

const DRAWER_WIDTH = 264;

interface NavItem {
  label: string;
  path: string;
  icon: ReactNode;
  badgeCount?: number;
  matchPrefix?: string;
}

export function AppLayout({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const { totalQuantity, subtotal } = useCart();

  const operationsNav: NavItem[] = [
    {
      label: 'Dashboard',
      path: '/',
      icon: <DashboardOutlinedIcon fontSize="small" />,
    },
    {
      label: 'Product Management',
      path: '/products/manage',
      icon: <Inventory2OutlinedIcon fontSize="small" />,
    },
    {
      label: 'Order Management',
      path: '/orders',
      matchPrefix: '/orders',
      icon: <ReceiptLongOutlinedIcon fontSize="small" />,
    },
  ];

  const storefrontNav: NavItem[] = [
    {
      label: 'Product Catalogue',
      path: '/catalogue',
      icon: <StorefrontOutlinedIcon fontSize="small" />,
    },
    {
      label: 'Shopping Cart',
      path: '/cart',
      icon: <ShoppingCartOutlinedIcon fontSize="small" />,
      badgeCount: totalQuantity,
    },
    {
      label: 'Checkout',
      path: '/checkout',
      icon: <PointOfSaleOutlinedIcon fontSize="small" />,
    },
  ];

  const isActive = (item: NavItem) => {
    if (item.path === '/') {
      return location.pathname === '/';
    }
    if (item.matchPrefix) {
      return location.pathname.startsWith(item.matchPrefix);
    }
    return location.pathname === item.path;
  };

  const renderSection = (title: string, items: NavItem[]) => (
    <Box sx={{ px: 1.5, mb: 2 }}>
      <Typography
        variant="caption"
        sx={{
          px: 1.5,
          mb: 0.75,
          display: 'block',
          color: '#94A3B8',
          fontWeight: 700,
          letterSpacing: '0.08em',
          fontSize: '0.68rem',
        }}
      >
        {title}
      </Typography>
      <List disablePadding>
        {items.map((item) => {
          const selected = isActive(item);
          return (
            <ListItemButton
              key={item.path}
              component={RouterLink}
              to={item.path}
              selected={selected}
              onClick={() => setMobileOpen(false)}
              sx={{
                borderRadius: 2,
                mb: 0.5,
                py: 1,
                px: 1.5,
                color: selected ? '#FFFFFF' : '#CBD5E1',
                bgcolor: selected ? 'rgba(59, 130, 246, 0.22)' : 'transparent',
                borderLeft: selected ? '3px solid #60A5FA' : '3px solid transparent',
                '&:hover': {
                  bgcolor: selected
                    ? 'rgba(59, 130, 246, 0.28)'
                    : 'rgba(148, 163, 184, 0.12)',
                  color: '#FFFFFF',
                },
                '&.Mui-selected': {
                  bgcolor: 'rgba(59, 130, 246, 0.22)',
                },
                '&.Mui-selected:hover': {
                  bgcolor: 'rgba(59, 130, 246, 0.28)',
                },
              }}
            >
              <ListItemIcon
                sx={{
                  minWidth: 36,
                  color: selected ? '#60A5FA' : '#94A3B8',
                }}
              >
                {item.badgeCount && item.badgeCount > 0 ? (
                  <Badge badgeContent={item.badgeCount} color="primary" max={99}>
                    {item.icon}
                  </Badge>
                ) : (
                  item.icon
                )}
              </ListItemIcon>
              <ListItemText
                primary={item.label}
                primaryTypographyProps={{
                  fontSize: '0.875rem',
                  fontWeight: selected ? 600 : 500,
                }}
              />
            </ListItemButton>
          );
        })}
      </List>
    </Box>
  );

  const drawerContent = (
    <Box
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: '#0F172A',
        color: '#F8FAFC',
      }}
    >
      <Stack
        direction="row"
        alignItems="center"
        spacing={1.5}
        sx={{ px: 2.5, py: 2.25 }}
      >
        <Box
          sx={{
            width: 36,
            height: 36,
            borderRadius: 2,
            background: 'linear-gradient(135deg, #2563EB 0%, #0F766E 100%)',
            display: 'grid',
            placeItems: 'center',
            color: '#FFFFFF',
            flexShrink: 0,
          }}
        >
          <LayersOutlinedIcon fontSize="small" />
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography
            variant="subtitle1"
            sx={{ color: '#FFFFFF', lineHeight: 1.15, fontWeight: 700 }}
          >
            CommerceOps
          </Typography>
          <Typography
            variant="caption"
            sx={{ color: '#94A3B8', display: 'block', lineHeight: 1.2 }}
          >
            Fulfilment Platform
          </Typography>
        </Box>
      </Stack>

      <Divider sx={{ borderColor: 'rgba(148, 163, 184, 0.16)', mb: 2 }} />

      <Box sx={{ flexGrow: 1, overflowY: 'auto' }}>
        {renderSection('OPERATIONS', operationsNav)}
        {renderSection('STOREFRONT', storefrontNav)}
      </Box>

      <Divider sx={{ borderColor: 'rgba(148, 163, 184, 0.16)' }} />
      <Box sx={{ px: 2.5, py: 2 }}>
        <Typography variant="caption" sx={{ color: '#64748B', display: 'block' }}>
          Backend API
        </Typography>
        <Typography
          variant="caption"
          sx={{ color: '#94A3B8', fontFamily: 'monospace', fontSize: '0.72rem' }}
        >
          localhost:8081/api/v1
        </Typography>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      <Box
        component="nav"
        aria-label="Primary navigation"
        sx={{ width: { md: DRAWER_WIDTH }, flexShrink: { md: 0 } }}
      >
        {isDesktop ? (
          <Drawer
            variant="permanent"
            open
            sx={{
              '& .MuiDrawer-paper': {
                boxSizing: 'border-box',
                width: DRAWER_WIDTH,
                borderRight: '1px solid #1E293B',
              },
            }}
          >
            {drawerContent}
          </Drawer>
        ) : (
          <Drawer
            variant="temporary"
            open={mobileOpen}
            onClose={() => setMobileOpen(false)}
            ModalProps={{ keepMounted: true }}
            sx={{
              '& .MuiDrawer-paper': {
                boxSizing: 'border-box',
                width: DRAWER_WIDTH,
              },
            }}
          >
            {drawerContent}
          </Drawer>
        )}
      </Box>

      <Box sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <AppBar
          position="sticky"
          color="inherit"
          elevation={0}
          sx={{
            bgcolor: '#FFFFFF',
            borderBottom: '1px solid #E2E8F0',
          }}
        >
          <Toolbar sx={{ justifyContent: 'space-between', gap: 2 }}>
            <Stack direction="row" alignItems="center" spacing={1.5}>
              {!isDesktop && (
                <IconButton
                  edge="start"
                  aria-label="Open navigation menu"
                  onClick={() => setMobileOpen(true)}
                >
                  <MenuIcon />
                </IconButton>
              )}
              <Chip
                size="small"
                label="Enterprise Commerce Suite"
                sx={{
                  bgcolor: '#EFF6FF',
                  color: '#1E40AF',
                  border: '1px solid #BFDBFE',
                }}
              />
            </Stack>

            <Stack direction="row" alignItems="center" spacing={1.5}>
              <Button
                component={RouterLink}
                to="/cart"
                variant="outlined"
                size="small"
                startIcon={
                  <Badge badgeContent={totalQuantity} color="primary" max={99}>
                    <ShoppingCartOutlinedIcon fontSize="small" />
                  </Badge>
                }
                sx={{
                  borderColor: '#CBD5E1',
                  color: 'text.primary',
                  '&:hover': { borderColor: 'primary.main', bgcolor: '#F8FAFC' },
                }}
              >
                <span className="tabular-nums">
                  Cart {totalQuantity > 0 ? `· ${formatCurrency(subtotal)}` : ''}
                </span>
              </Button>
            </Stack>
          </Toolbar>
        </AppBar>

        <Box
          component="main"
          sx={{
            flexGrow: 1,
            p: { xs: 2, sm: 3, lg: 4 },
            maxWidth: 1440,
            width: '100%',
            mx: 'auto',
          }}
        >
          {children}
        </Box>
      </Box>
    </Box>
  );
}
