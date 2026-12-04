import { Link, Outlet } from "@tanstack/react-router";
import {
  Box,
  Boxes,
  Database,
  Hammer,
  Layers3,
  RefreshCw,
  Settings,
  Unplug,
} from "lucide-react";

import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "../components/ui/tooltip";
import { AppMetadataStatus } from "../features/engine/app-metadata-status";
import { ThemeControl } from "./theme-control";

const navigation = [
  { to: "/containers", label: "Containers", icon: Box },
  { to: "/images", label: "Images", icon: Layers3 },
  { to: "/volumes", label: "Volumes", icon: Database },
  { to: "/builds", label: "Builds", icon: Hammer },
  { to: "/settings", label: "Settings", icon: Settings },
] as const;

export function AppShell() {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span aria-hidden="true" className="brand__mark"><Boxes size={21} /></span>
          <div><strong>Dokinux</strong><span>Engine workspace</span></div>
        </div>
        <nav aria-label="Primary navigation" className="primary-nav">
          {navigation.map(({ icon: Icon, label, to }) => (
            <Link activeProps={{ "aria-current": "page", className: "is-active" }} className="nav-link" key={to} to={to}>
              <Icon aria-hidden="true" size={18} />
              <span>{label}</span>
            </Link>
          ))}
        </nav>
        <div className="sidebar__footer">
          <span>Theme</span>
          <ThemeControl />
        </div>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <div className="engine-summary">
            <span aria-hidden="true" className="status-dot" />
            <div><span>Engine</span><strong>Disconnected</strong></div>
            <Badge><Unplug aria-hidden="true" size={13} /> No active endpoint</Badge>
          </div>
          <Tooltip>
            <TooltipTrigger asChild>
              <span
                aria-label="Refresh engine data is unavailable while disconnected"
                role="group"
                tabIndex={0}
              >
                <Button aria-label="Refresh engine data (not available while disconnected)" disabled size="icon">
                  <RefreshCw aria-hidden="true" size={17} />
                </Button>
              </span>
            </TooltipTrigger>
            <TooltipContent>Refresh becomes available after an engine connection.</TooltipContent>
          </Tooltip>
        </header>

        <main className="main-content"><Outlet /></main>

        <footer aria-label="Application status" className="status-strip">
          <div className="status-strip__connection"><span aria-hidden="true" className="status-dot" /> Disconnected</div>
          <dl>
            <div><dt>Containers</dt><dd>—</dd></div>
            <div><dt>Images</dt><dd>—</dd></div>
            <div><dt>Volumes</dt><dd>—</dd></div>
            <div><dt>Disk</dt><dd>—</dd></div>
          </dl>
          <div className="status-strip__about"><AppMetadataStatus /></div>
        </footer>
      </div>
    </div>
  );
}
