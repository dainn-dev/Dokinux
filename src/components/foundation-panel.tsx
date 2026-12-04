import { Cable, ShieldCheck, Waypoints } from "lucide-react";

const foundations = [
  { icon: Waypoints, label: "Typed command boundary", detail: "Generated TypeScript bindings connect this shell to owned Rust DTOs." },
  { icon: ShieldCheck, label: "Restricted capability", detail: "The metadata command is granted only to the main application window." },
  { icon: Cable, label: "Engine intentionally disconnected", detail: "Discovery and resource operations begin in Phase 2." },
];

export function FoundationPanel() {
  return (
    <div className="foundation-panel">
      <div>
        <p className="eyebrow">Foundation ready</p>
        <h2>Connect with confidence, not assumptions.</h2>
        <p>Dokinux currently exposes only harmless application metadata. Engine behavior is not simulated in this phase.</p>
      </div>
      <ul>
        {foundations.map(({ detail, icon: Icon, label }) => (
          <li key={label}>
            <span className="foundation-panel__icon"><Icon aria-hidden="true" size={18} /></span>
            <div><strong>{label}</strong><p>{detail}</p></div>
          </li>
        ))}
      </ul>
    </div>
  );
}
