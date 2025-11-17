import { useQuery } from "@tanstack/react-query";
import type { User } from "@shared/schema";

export function useAuth() {
  const { data, isLoading } = useQuery<User | { user: null } | null>({
    queryKey: ["/api/auth/user"],
    retry: false,
  });

  // Handle both direct User response and { user: null } response
  const user = data && typeof data === "object" && "user" in data ? data.user : data;

  return {
    user: user as User | null | undefined,
    isLoading,
    isAuthenticated: !!user,
  };
}
