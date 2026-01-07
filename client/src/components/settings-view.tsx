import { Moon, Sun, Trash2, Download, Upload, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

interface SettingsViewProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onExportData: () => void;
  onImportData: () => void;
  onClearData: () => void;
  blockCount: number;
  itemCount: number;
}

export function SettingsView({
  theme,
  onToggleTheme,
  onExportData,
  onImportData,
  onClearData,
  blockCount,
  itemCount,
}: SettingsViewProps) {
  return (
    <div className="p-4 pb-20 space-y-4 max-w-lg mx-auto">
      <h1 className="text-2xl font-bold mb-6">Settings</h1>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Appearance</CardTitle>
          <CardDescription>Customize how the app looks</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {theme === 'light' ? (
                <Sun className="w-5 h-5" />
              ) : (
                <Moon className="w-5 h-5" />
              )}
              <div>
                <p className="font-medium text-sm">Dark Mode</p>
                <p className="text-xs text-muted-foreground">
                  {theme === 'dark' ? 'Currently enabled' : 'Currently disabled'}
                </p>
              </div>
            </div>
            <Switch
              checked={theme === 'dark'}
              onCheckedChange={onToggleTheme}
              data-testid="switch-theme"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Data Management</CardTitle>
          <CardDescription>Export, import, or clear your data</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Button
            variant="secondary"
            className="w-full justify-start"
            onClick={onExportData}
            data-testid="button-export"
          >
            <Download className="w-4 h-4 mr-3" />
            Export Data
          </Button>
          <Button
            variant="secondary"
            className="w-full justify-start"
            onClick={onImportData}
            data-testid="button-import"
          >
            <Upload className="w-4 h-4 mr-3" />
            Import Data
          </Button>
          <Button
            variant="destructive"
            className="w-full justify-start"
            onClick={onClearData}
            data-testid="button-clear-data"
          >
            <Trash2 className="w-4 h-4 mr-3" />
            Clear All Data
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Statistics</CardTitle>
          <CardDescription>Your list manager at a glance</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            <div className="text-center p-4 bg-muted rounded-lg">
              <p className="text-2xl font-bold" data-testid="text-block-count">
                {blockCount}
              </p>
              <p className="text-xs text-muted-foreground">Lists</p>
            </div>
            <div className="text-center p-4 bg-muted rounded-lg">
              <p className="text-2xl font-bold" data-testid="text-item-count">
                {itemCount}
              </p>
              <p className="text-xs text-muted-foreground">Items</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">About</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-start gap-3">
            <Info className="w-5 h-5 text-muted-foreground flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-sm">Concurrent List Manager</p>
              <p className="text-xs text-muted-foreground mt-1">
                A mobile-first web application for managing multiple hierarchical lists simultaneously.
                View and edit multiple unrelated lists side-by-side to ensure nothing falls through the cracks.
              </p>
              <p className="text-xs text-muted-foreground mt-2">Version 1.0.0</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
