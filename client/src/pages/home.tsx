import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import AdminDashboard from "./admin";
import StaffWelcomePage from "./staff-welcome";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FormInput } from "@/components/common";

interface SystemStatus {
  systemInitialized: boolean;
  hasAdmin: boolean;
  themeColor: string;
}

type OnboardingStep = "name" | "password" | "invitation" | "complete";

export default function HomePage() {
  const { user, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  
  const [onboardingStep, setOnboardingStep] = useState<OnboardingStep>("complete");
  const [nameForm, setNameForm] = useState({ firstName: "", lastName: "" });
  const [passwordForm, setPasswordForm] = useState({ password: "", confirmPassword: "" });
  const [invitationCode, setInvitationCode] = useState("");
  const [onboardingError, setOnboardingError] = useState("");

  const { data: status, isLoading: statusLoading } = useQuery<SystemStatus>({
    queryKey: ["/api/system/status"],
  });

  const initializeMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/system/initialize");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/system/status"] });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      setOnboardingStep("complete");
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const completeNameMutation = useMutation({
    mutationFn: async (data: { firstName: string; lastName: string }) => {
      const res = await apiRequest("POST", "/api/users/complete-name", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const completeOnboardingMutation = useMutation({
    mutationFn: async (data: { firstName: string; lastName: string; password: string; invitationCode: string }) => {
      const res = await apiRequest("POST", "/api/users/complete-onboarding", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      setOnboardingStep("complete");
    },
    onError: (error: Error) => {
      setOnboardingError(error.message);
    },
  });

  useEffect(() => {
    if (!authLoading && !statusLoading && user && status) {
      const needsName = !user.firstName || !user.lastName;
      const hasPassword = !!(user as any).hasPassword;
      const hasAdmin = status.hasAdmin;
      const isAdmin = user.role === "admin";
      const isPreCreatedStaff = hasPassword && user.role === "staff";

      // First user setup (no admin exists)
      if (!hasAdmin && needsName) {
        setOnboardingStep("name");
      } else if (!hasAdmin && !needsName) {
        initializeMutation.mutate();
      } 
      // Admin user - if needs name, show name form, otherwise complete
      else if (isAdmin && needsName) {
        setOnboardingStep("name");
      } else if (isAdmin) {
        setOnboardingStep("complete");
      }
      // User was pre-created by admin (has password) - just log them in
      else if (isPreCreatedStaff) {
        setOnboardingStep("complete");
      }
      // New self-registered user (no password) - needs full onboarding
      else if (!hasPassword && needsName) {
        setOnboardingStep("name");
      } else if (!hasPassword && !needsName) {
        setOnboardingStep("password");
      } else {
        setOnboardingStep("complete");
      }
    }
  }, [user, status, authLoading, statusLoading]);

  const handleNameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameForm.firstName || !nameForm.lastName) {
      setOnboardingError("Please enter both first and last name");
      return;
    }
    setOnboardingError("");

    const isAdmin = user?.role === "admin";

    if (!status?.hasAdmin) {
      // First user - save name and initialize as admin
      completeNameMutation.mutate(nameForm, {
        onSuccess: () => {
          initializeMutation.mutate();
        },
      });
    } else if (isAdmin) {
      // Existing admin just needs to save their name
      completeNameMutation.mutate(nameForm, {
        onSuccess: () => {
          setOnboardingStep("complete");
        },
      });
    } else {
      // New staff user - needs password and invitation code
      setOnboardingStep("password");
    }
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordForm.password !== passwordForm.confirmPassword) {
      setOnboardingError("Passwords do not match");
      return;
    }
    if (passwordForm.password.length < 8) {
      setOnboardingError("Password must be at least 8 characters");
      return;
    }
    setOnboardingError("");
    setOnboardingStep("invitation");
  };

  const handleInvitationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!invitationCode) {
      setOnboardingError("Please enter the invitation code");
      return;
    }
    setOnboardingError("");
    completeOnboardingMutation.mutate({
      firstName: nameForm.firstName,
      lastName: nameForm.lastName,
      password: passwordForm.password,
      invitationCode,
    });
  };

  if (authLoading || statusLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="space-y-4 w-full max-w-md p-8">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-8 w-1/2" />
        </div>
      </div>
    );
  }

  if (onboardingStep !== "complete") {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Dialog open={true} onOpenChange={() => {}}>
          <DialogContent className="sm:max-w-md" onPointerDownOutside={(e) => e.preventDefault()}>
            {onboardingStep === "name" && (
              <>
                <DialogHeader>
                  <DialogTitle>Welcome! Let's get started</DialogTitle>
                  <DialogDescription>
                    Please enter your first and last name
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleNameSubmit} className="space-y-4">
                  <FormInput
                    id="onboardFirstName"
                    label="First Name"
                    value={nameForm.firstName}
                    onChange={(e) => setNameForm({ ...nameForm, firstName: e.target.value })}
                    required
                  />
                  <FormInput
                    id="onboardLastName"
                    label="Last Name"
                    value={nameForm.lastName}
                    onChange={(e) => setNameForm({ ...nameForm, lastName: e.target.value })}
                    required
                  />
                  {onboardingError && (
                    <p className="text-sm text-destructive">{onboardingError}</p>
                  )}
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={completeNameMutation.isPending || initializeMutation.isPending}
                    data-testid="button-continue-name"
                  >
                    {completeNameMutation.isPending || initializeMutation.isPending
                      ? "Processing..."
                      : "Continue"}
                  </Button>
                </form>
              </>
            )}

            {onboardingStep === "password" && (
              <>
                <DialogHeader>
                  <DialogTitle>Create your password</DialogTitle>
                  <DialogDescription>
                    Set a secure password for your account
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handlePasswordSubmit} className="space-y-4">
                  <FormInput
                    id="onboardPassword"
                    label="Password"
                    type="password"
                    value={passwordForm.password}
                    onChange={(e) => setPasswordForm({ ...passwordForm, password: e.target.value })}
                    required
                    showPasswordToggle
                    helperText="Minimum 8 characters"
                  />
                  <FormInput
                    id="onboardConfirmPassword"
                    label="Confirm Password"
                    type="password"
                    value={passwordForm.confirmPassword}
                    onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                    required
                    showPasswordToggle
                  />
                  {onboardingError && (
                    <p className="text-sm text-destructive">{onboardingError}</p>
                  )}
                  <Button type="submit" className="w-full" data-testid="button-continue-password">
                    Continue
                  </Button>
                </form>
              </>
            )}

            {onboardingStep === "invitation" && (
              <>
                <DialogHeader>
                  <DialogTitle>Enter invitation code</DialogTitle>
                  <DialogDescription>
                    Please enter the invitation code provided by your administrator
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleInvitationSubmit} className="space-y-4">
                  <FormInput
                    id="onboardInvitationCode"
                    label="Invitation Code"
                    value={invitationCode}
                    onChange={(e) => {
                      setInvitationCode(e.target.value.toUpperCase());
                      setOnboardingError("");
                    }}
                    required
                    placeholder="Enter 8-character code"
                  />
                  {onboardingError && (
                    <p className="text-sm text-destructive" data-testid="text-invitation-error">
                      {onboardingError}
                    </p>
                  )}
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={completeOnboardingMutation.isPending}
                    data-testid="button-submit-invitation"
                  >
                    {completeOnboardingMutation.isPending ? "Verifying..." : "Complete Setup"}
                  </Button>
                </form>
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  if (user?.role === "admin") {
    return <AdminDashboard />;
  }

  return <StaffWelcomePage />;
}
