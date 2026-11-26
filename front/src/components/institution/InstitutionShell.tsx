"use client";

import DashboardIcon from "@mui/icons-material/Dashboard";
import DescriptionIcon from "@mui/icons-material/Description";
import LinkIcon from "@mui/icons-material/Link";
import LogoutIcon from "@mui/icons-material/Logout";
import ManageAccountsIcon from "@mui/icons-material/ManageAccounts";
import MenuIcon from "@mui/icons-material/Menu";
import {
  AppBar,
  Avatar,
  Box,
  Button,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { type ReactNode, useState } from "react";

const SIDEBAR_WIDTH = 260;

/** Pages the middleware sends an account to before it can see the dashboard. */
const GATE_PATHS = ["/institution/onboarding", "/institution/termos"];

const NAV_ITEMS = [
  { label: "Resumo", href: "/institution", icon: DashboardIcon },
  { label: "Links de convite", href: "/institution/links", icon: LinkIcon },
  { label: "Conta", href: "/institution/conta", icon: ManageAccountsIcon },
  { label: "Termos de uso", href: "/termos", icon: DescriptionIcon },
];

function Brand() {
  return (
    <Box>
      <Typography
        variant="h6"
        component="p"
        sx={{ fontWeight: 800, letterSpacing: "-0.025em", lineHeight: 1.2 }}
      >
        Desconf
        <Box component="span" sx={{ color: "secondary.main" }}>
          IA
        </Box>
      </Typography>
      <Typography variant="caption" sx={{ color: "text.secondary" }}>
        Painel da instituição
      </Typography>
    </Box>
  );
}

function SignOutButton() {
  return (
    <Button
      variant="outlined"
      size="small"
      startIcon={<LogoutIcon fontSize="small" />}
      onClick={() => signOut({ callbackUrl: "/login" })}
    >
      Sair
    </Button>
  );
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const institutionName = session?.user?.institutionName ?? "Instituição";

  return (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <Toolbar sx={{ px: 3 }}>
        <Brand />
      </Toolbar>
      <Divider />
      <Box component="nav" aria-label="Painel" sx={{ flex: 1 }}>
        <List sx={{ px: 2, py: 2 }}>
          {NAV_ITEMS.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;
            return (
              <ListItem key={item.href} disablePadding sx={{ mb: 0.5 }}>
                <ListItemButton
                  component={Link}
                  href={item.href}
                  onClick={onNavigate}
                  selected={isActive}
                  aria-current={isActive ? "page" : undefined}
                  sx={{ borderRadius: 2 }}
                >
                  <ListItemIcon sx={{ minWidth: 40 }}>
                    <Icon fontSize="small" />
                  </ListItemIcon>
                  <ListItemText primary={item.label} />
                </ListItemButton>
              </ListItem>
            );
          })}
        </List>
      </Box>
      <Divider />
      <Box sx={{ p: 2 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 2 }}>
          <Avatar
            sx={{ width: 36, height: 36, bgcolor: "primary.main" }}
            aria-hidden
          >
            {institutionName.charAt(0).toUpperCase()}
          </Avatar>
          <Typography
            variant="body2"
            sx={{
              fontWeight: 600,
              minWidth: 0,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {institutionName}
          </Typography>
        </Box>
        <SignOutButton />
      </Box>
    </Box>
  );
}

/** Header-only shell of the onboarding and terms gates: nothing to navigate to yet. */
function GateShell({ children }: { children: ReactNode }) {
  return (
    <>
      <Toolbar
        component="header"
        sx={{ gap: 2, borderBottom: 1, borderColor: "divider" }}
      >
        <Box sx={{ flexGrow: 1 }}>
          <Brand />
        </Box>
        <SignOutButton />
      </Toolbar>
      <Box component="main" sx={{ p: { xs: 2, md: 4 } }}>
        {children}
      </Box>
    </>
  );
}

function DashboardShell({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: isMobile ? "column" : "row",
        minHeight: "100%",
      }}
    >
      {isMobile ? (
        <>
          <AppBar
            position="sticky"
            color="inherit"
            elevation={0}
            sx={{ borderBottom: 1, borderColor: "divider" }}
          >
            <Toolbar sx={{ gap: 1 }}>
              <IconButton
                edge="start"
                onClick={() => setMobileOpen(true)}
                aria-label="Abrir menu"
              >
                <MenuIcon />
              </IconButton>
              <Brand />
            </Toolbar>
          </AppBar>
          <Drawer
            variant="temporary"
            open={mobileOpen}
            onClose={() => setMobileOpen(false)}
            ModalProps={{ keepMounted: true }}
            sx={{ "& .MuiDrawer-paper": { width: SIDEBAR_WIDTH } }}
          >
            <SidebarContent onNavigate={() => setMobileOpen(false)} />
          </Drawer>
        </>
      ) : (
        <Box
          component="aside"
          sx={{
            width: SIDEBAR_WIDTH,
            flexShrink: 0,
            position: "sticky",
            top: 0,
            height: "100vh",
            bgcolor: "background.paper",
            borderRight: 1,
            borderColor: "divider",
          }}
        >
          <SidebarContent />
        </Box>
      )}
      <Box component="main" sx={{ flex: 1, minWidth: 0, p: { xs: 2, md: 4 } }}>
        {children}
      </Box>
    </Box>
  );
}

/**
 * Brand and navigation of every /institution route. Adapted from the
 * Guardião's sidebar. The onboarding and terms gates get only the header,
 * because there is nothing to navigate to yet.
 */
export default function InstitutionShell({
  children,
}: {
  children: ReactNode;
}) {
  const pathname = usePathname();
  const Shell = GATE_PATHS.includes(pathname) ? GateShell : DashboardShell;
  return <Shell>{children}</Shell>;
}
