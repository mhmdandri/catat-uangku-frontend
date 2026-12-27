"use client";
import { Switch } from "@/components/ui/switch";
import { SelectCurrency } from "../SelectCurrency";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { Tabs, TabsList, TabsTrigger } from "../ui/tabs";
import { Computer, LoaderIcon, Moon, Sun } from "lucide-react";
import { Preferences } from "@/lib/types/profile";
import { PeriodStartDayPicker } from "../period/PeriodStartDayPicker";
import { normalizePeriodStartDay } from "@/lib/periodHelpers";

type Props = {
  preferences: Preferences;
  periodStartDay?: number;
  isSavingPeriod?: boolean;
  onPeriodStartDayChange?: (day: number) => void;
  onPreferenceChange: (
    category: keyof Preferences,
    key: string,
    value: unknown
  ) => void;
};

const LANGUAGES = [
  { code: "id", label: "Indonesia" },
  { code: "en", label: "English" },
] as const;

const ProfilePreferencesTab: React.FC<Props> = ({
  preferences,
  periodStartDay = 1,
  isSavingPeriod = false,
  onPeriodStartDayChange,
  onPreferenceChange,
}) => {
  const normalizedDay = normalizePeriodStartDay(periodStartDay);

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border bg-card p-4 sm:p-6 shadow-sm">
        <h3 className="mb-4 text-lg text-foreground">Pengaturan Umum</h3>
        <div className="space-y-4">
          {onPeriodStartDayChange && (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
              <div>
                <label
                  htmlFor="pref-period-start-day"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground"
                >
                  Periode Awal
                  {isSavingPeriod && (
                    <LoaderIcon className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
                  )}
                </label>
                <p className="text-xs text-muted-foreground">
                  Pilih periode awal tanggal
                </p>
              </div>
              <div className="w-full sm:w-64">
                <PeriodStartDayPicker
                  id="pref-period-start-day"
                  value={normalizedDay}
                  disabled={isSavingPeriod}
                  onChange={onPeriodStartDayChange}
                  className="h-auto min-h-11 sm:min-h-10 py-2.5 sm:py-2"
                />
              </div>
            </div>
          )}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <div>
              <label
                htmlFor="pref-currency"
                className="text-sm font-medium text-foreground"
              >
                Mata Uang
              </label>
              <p className="text-xs text-muted-foreground">
                Pilih mata uang default untuk rekening baru
              </p>
            </div>
            <div className="w-full sm:w-64">
              <SelectCurrency
                id="pref-currency"
                value={preferences.currency}
                onChange={(value) => onPreferenceChange("currency", "", value)}
              />
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <div>
              <label
                htmlFor="pref-language"
                className="text-sm font-medium text-foreground"
              >
                Bahasa
              </label>
              <p className="text-xs text-muted-foreground">
                Pilih bahasa interface
              </p>
            </div>
            <div className="w-full sm:w-64">
              <Select
                name="language"
                value={preferences.language}
                onValueChange={(value) =>
                  onPreferenceChange("language", "", value)
                }
              >
                <SelectTrigger
                  id="pref-language"
                  className="w-full h-auto min-h-11 sm:min-h-10 py-2.5 sm:py-2"
                >
                  <SelectValue placeholder="Pilih bahasa" />
                </SelectTrigger>
                <SelectContent>
                  {LANGUAGES.map((lang) => (
                    <SelectItem
                      key={lang.code}
                      value={lang.code}
                      className="py-2.5 sm:py-2"
                    >
                      <div className="flex w-full items-center gap-2">
                        <span className="w-8 shrink-0 text-xs font-medium uppercase text-muted-foreground">
                          {lang.code}
                        </span>
                        <span className="min-w-0 flex-1 truncate">
                          {lang.label}
                        </span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <div>
              <p className="text-sm font-medium text-foreground">Tema</p>
              <p className="text-xs text-muted-foreground">
                Pilih tema tampilan
              </p>
            </div>
            <Tabs
              value={preferences.theme}
              className="w-full sm:w-64"
              onValueChange={(value) => onPreferenceChange("theme", "", value)}
            >
              <TabsList className="grid h-11 sm:h-10 w-full grid-cols-3">
                <TabsTrigger value="system" className="gap-1.5">
                  <Computer />
                  System
                </TabsTrigger>
                <TabsTrigger value="light" className="gap-1.5">
                  <Sun />
                  Light
                </TabsTrigger>
                <TabsTrigger value="dark" className="gap-1.5">
                  <Moon />
                  Dark
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-4 sm:p-6 shadow-sm">
        <h3 className="mb-4 text-lg text-foreground">Notifikasi</h3>
        <div className="space-y-4">
          {[
            {
              key: "email",
              title: "Email Notifikasi",
              desc: "Terima notifikasi via email",
            },
            {
              key: "push",
              title: "Push Notifikasi",
              desc: "Terima notifikasi push",
            },
            {
              key: "budgetAlert",
              title: "Peringatan Budget",
              desc: "Notifikasi saat budget hampir habis",
            },
            {
              key: "transactionReminder",
              title: "Pengingat Transaksi",
              desc: "Ingatkan untuk catat transaksi harian",
            },
          ].map((item) => (
            <div
              key={item.key}
              className="flex items-center justify-between gap-4"
            >
              <div>
                <p className="text-sm font-medium text-foreground">
                  {item.title}
                </p>
                <p className="text-xs text-muted-foreground">{item.desc}</p>
              </div>
              <Switch
                checked={
                  preferences.notifications[
                    item.key as keyof Preferences["notifications"]
                  ]
                }
                onCheckedChange={(checked) =>
                  onPreferenceChange("notifications", item.key, checked)
                }
                aria-label={item.title}
              />
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-4 sm:p-6 shadow-sm">
        <h3 className="mb-4 text-lg text-foreground">Privasi</h3>
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-foreground">
                Tampilkan Saldo
              </p>
              <p className="text-xs text-muted-foreground">
                Tampilkan saldo di menu Rekening secara default
              </p>
            </div>
            <Switch
              checked={preferences.privacy.showBalance}
              onCheckedChange={(checked) =>
                onPreferenceChange("privacy", "showBalance", checked)
              }
              aria-label="Tampilkan Saldo"
            />
          </div>

          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-foreground">
                Profil Publik
              </p>
              <p className="text-xs text-muted-foreground">
                Izinkan orang lain melihat profil Anda
              </p>
            </div>
            <Switch
              checked={preferences.privacy.profilePublic}
              onCheckedChange={(checked) =>
                onPreferenceChange("privacy", "profilePublic", checked)
              }
              aria-label="Profil Publik"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfilePreferencesTab;
