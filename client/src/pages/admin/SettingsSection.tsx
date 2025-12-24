import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ColorPicker, FileUpload } from "@/components/common";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { SystemSettings } from "@shared/models/auth";

const settingsSchema = z.object({
  companyName: z.string().min(1, "Company name is required"),
  companyEmail: z.string().email("Invalid email address"),
  companyLogoUrl: z.string().nullable().optional(),
  themeColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Invalid color format"),
});

type SettingsFormData = z.infer<typeof settingsSchema>;

export default function SettingsSection() {
  const { toast } = useToast();

  const { data: settings, isLoading } = useQuery<SystemSettings>({
    queryKey: ["/api/settings"],
  });

  const form = useForm<SettingsFormData>({
    resolver: zodResolver(settingsSchema),
    values: {
      companyName: settings?.companyName || "",
      companyEmail: settings?.companyEmail || "",
      companyLogoUrl: settings?.companyLogoUrl || null,
      themeColor: settings?.themeColor || "#6366f1",
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: SettingsFormData) => {
      const res = await apiRequest("PATCH", "/api/settings", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/settings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/system/status"] });
      toast({ title: "Settings saved successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const onSubmit = (data: SettingsFormData) => {
    updateMutation.mutate(data);
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-4 w-64" />
        </CardHeader>
        <CardContent className="space-y-6">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-32 w-32" />
          <Skeleton className="h-10 w-full" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Settings</CardTitle>
        <CardDescription>
          Configure your company information and system preferences
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="companyName">
              Company Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="companyName"
              placeholder="Enter company name"
              {...form.register("companyName")}
              data-testid="input-company-name"
            />
            {form.formState.errors.companyName && (
              <p className="text-sm text-destructive">
                {form.formState.errors.companyName.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="companyEmail">
              Company Email <span className="text-destructive">*</span>
            </Label>
            <Input
              id="companyEmail"
              type="email"
              placeholder="contact@company.com"
              {...form.register("companyEmail")}
              data-testid="input-company-email"
            />
            {form.formState.errors.companyEmail && (
              <p className="text-sm text-destructive">
                {form.formState.errors.companyEmail.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label>Company Logo</Label>
            <Tabs defaultValue="url" className="w-full">
              <TabsList className="grid w-full grid-cols-2 max-w-xs">
                <TabsTrigger value="url" data-testid="tab-logo-url">URL</TabsTrigger>
                <TabsTrigger value="upload" data-testid="tab-logo-upload">Upload</TabsTrigger>
              </TabsList>
              <TabsContent value="url" className="space-y-2">
                <Input
                  placeholder="https://example.com/logo.png"
                  value={form.watch("companyLogoUrl") || ""}
                  onChange={(e) => form.setValue("companyLogoUrl", e.target.value || null)}
                  data-testid="input-logo-url"
                />
              </TabsContent>
              <TabsContent value="upload">
                <FileUpload
                  value={form.watch("companyLogoUrl")}
                  onChange={(url) => form.setValue("companyLogoUrl", url)}
                  previewSize={150}
                />
              </TabsContent>
            </Tabs>
            {form.watch("companyLogoUrl") && (
              <div className="mt-4">
                <p className="text-sm text-muted-foreground mb-2">Preview:</p>
                <img
                  src={form.watch("companyLogoUrl") || undefined}
                  alt="Company logo preview"
                  className="h-[150px] w-[150px] object-contain rounded-md border"
                  data-testid="img-logo-preview"
                />
              </div>
            )}
          </div>

          <ColorPicker
            label="Theme Color"
            value={form.watch("themeColor")}
            onChange={(color) => form.setValue("themeColor", color)}
          />

          <Button
            type="submit"
            disabled={updateMutation.isPending}
            data-testid="button-save-settings"
          >
            {updateMutation.isPending ? "Saving..." : "Save Settings"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
