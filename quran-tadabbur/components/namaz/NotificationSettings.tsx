"use client";

import type { NotificationPrefs } from "@/hooks/usePrayerNotifications";
import { PRAYER_NAMES, type PrayerName } from "@/lib/namaz";
import Button from "@/components/ui/Button";

type NotificationSettingsProps = {
  prefs: NotificationPrefs;
  setPrefs: React.Dispatch<React.SetStateAction<NotificationPrefs>>;
  permission: NotificationPermission;
  onRequestPermission: () => void;
};

export default function NotificationSettings({
  prefs,
  setPrefs,
  permission,
  onRequestPermission,
}: NotificationSettingsProps) {
  const toggle = (name: PrayerName) => {
    setPrefs((p) => ({
      ...p,
      [name]: { ...p[name], enabled: !p[name].enabled },
    }));
  };

  return (
    <section className="rounded-xl border border-cream-dark bg-white p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-navy text-sm">Prayer reminders</h3>
        {permission !== "granted" && (
          <Button size="sm" variant="ghost" onClick={onRequestPermission}>
            Enable notifications
          </Button>
        )}
      </div>
      <ul className="space-y-2 text-sm">
        {PRAYER_NAMES.map((name) => (
          <li key={name} className="flex items-center justify-between gap-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={prefs[name].enabled}
                onChange={() => toggle(name)}
                className="rounded border-cream-dark"
              />
              <span className="text-navy">
                {name} reminder
                {name === "Fajr" && prefs[name].minutesBefore > 0
                  ? `: ${prefs[name].minutesBefore} min before`
                  : name !== "Fajr"
                    ? ": at prayer time"
                    : ""}
              </span>
            </label>
          </li>
        ))}
      </ul>
      {permission === "denied" && (
        <p className="text-xs text-red-600">
          Notifications blocked. Enable them in your browser settings.
        </p>
      )}
    </section>
  );
}
