import { Laptop, Moon, Sun } from "lucide-react";

import { useTheme, type ThemePreference } from "./theme";

const options: Array<{ value: ThemePreference; label: string; icon: typeof Sun }> = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Laptop },
];

export function ThemeControl() {
  const { preference, setPreference } = useTheme();

  return (
    <div aria-label="Color theme" className="theme-control" role="group">
      {options.map(({ value, label, icon: Icon }) => (
        <button
          aria-label={`${label} theme`}
          aria-pressed={preference === value}
          className="theme-control__button"
          key={value}
          onClick={() => setPreference(value)}
          title={`${label} theme`}
          type="button"
        >
          <Icon aria-hidden="true" size={15} />
        </button>
      ))}
    </div>
  );
}
