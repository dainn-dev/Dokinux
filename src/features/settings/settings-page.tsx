import { Palette, Settings } from "lucide-react";
import { PageFrame } from "../../components/page-frame";
import { ThemeControl } from "../../app/theme-control";
import { useTheme } from "../../app/theme";

export function SettingsPage() {
  const { resolvedTheme } = useTheme();

  return (
    <PageFrame title="Settings" description="Local appearance preferences for the Dokinux shell." icon={<Settings size={22} />}>
      <div className="settings-card">
        <span className="settings-card__icon"><Palette aria-hidden="true" size={20} /></span>
        <div>
          <h2>Appearance</h2>
          <p>Choose a light, dark, or system-aware theme. Active palette: {resolvedTheme}.</p>
        </div>
        <ThemeControl />
      </div>
    </PageFrame>
  );
}
