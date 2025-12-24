import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { User } from "@shared/models/auth";

interface AuthResponse {
  user: User | null;
  isDeactivated: boolean;
  deactivatedMessage?: string;
}

async function fetchUser(): Promise<AuthResponse> {
  const response = await fetch("/api/auth/user", {
    credentials: "include",
  });

  if (response.status === 401) {
    return { user: null, isDeactivated: false };
  }

  if (response.status === 403) {
    const data = await response.json();
    return { user: null, isDeactivated: true, deactivatedMessage: data.message };
  }

  if (!response.ok) {
    throw new Error(`${response.status}: ${response.statusText}`);
  }

  const user = await response.json();
  return { user, isDeactivated: false };
}

async function logout(): Promise<void> {
  window.location.href = "/api/logout";
}

export function useAuth() {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery<AuthResponse>({
    queryKey: ["/api/auth/user"],
    queryFn: fetchUser,
    retry: false,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  const logoutMutation = useMutation({
    mutationFn: logout,
    onSuccess: () => {
      queryClient.setQueryData(["/api/auth/user"], { user: null, isDeactivated: false });
    },
  });

  return {
    user: data?.user ?? null,
    isLoading,
    isAuthenticated: !!data?.user,
    isDeactivated: data?.isDeactivated ?? false,
    deactivatedMessage: data?.deactivatedMessage,
    logout: logoutMutation.mutate,
    isLoggingOut: logoutMutation.isPending,
  };
}
