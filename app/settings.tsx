import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Platform, ScrollView, Text, View } from "react-native";
import { AppHeader } from "@/components/ui/AppHeader";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/hooks/useAuth";
import { useRouter } from "expo-router";
import { oauthRedirectUri, signInWithGoogle, supabase, supabaseConfigured, warmUpBrowser } from "@/lib/supabase";
import { syncAll, type SyncResult } from "@/lib/sync";
import { setOfflineMode } from "@/lib/appMode";

export default function SettingsScreen() {
  const { session, loading } = useAuth();
  const router = useRouter();
  const [signingIn, setSigningIn] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<SyncResult | null>(null);
  // Web OAuth errors (e.g. bad_oauth_state) arrive as URL params when Google
  // redirects back — read them once at mount instead of syncing in an effect
  const [error, setError] = useState<string | null>(() => {
    if (Platform.OS !== "web") return null;
    const params = new URLSearchParams(window.location.search);
    const oauthError = params.get("error_description") ?? params.get("error");
    return oauthError ? decodeURIComponent(oauthError.replace(/\+/g, " ")) : null;
  });

  useEffect(() => {
    warmUpBrowser();
    // Clear the OAuth error from the URL so a refresh doesn't re-surface it
    if (Platform.OS === "web" && window.location.search) {
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, []);

  const handleSignIn = useCallback(async () => {
    if (signingIn) return;
    setSigningIn(true);
    setError(null);
    const result = await signInWithGoogle();
    setSigningIn(false);
    if (!result.ok) {
      setError(result.error ?? "Sign-in failed.");
      return;
    }
    // Sign-in successful — sync can be triggered manually from the Sync button
    // to avoid double-sync race conditions and give the user control.
    router.replace("/(tabs)");
  }, [signingIn, router]);

  const handleSyncNow = useCallback(async () => {
    if (syncing) return;
    setSyncing(true);
    setError(null);
    try {
      const result = await syncAll();
      setSyncResult(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sync failed.");
    } finally {
      setSyncing(false);
    }
  }, [syncing]);

  const handleSignOut = useCallback(async () => {
    setError(null);
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) setError(signOutError.message);
    // Stay in the app after signing out — local data remains
    await setOfflineMode(true);
    setSyncResult(null);
  }, []);

  return (
    <View className="flex-1 bg-bg-surface-secondary">
      <AppHeader title="Settings" />
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-4 pb-10 pt-2 gap-4"
        bounces={false}
        alwaysBounceVertical={false}
        overScrollMode="never"
        showsVerticalScrollIndicator={false}
      >
        {/* Account */}
        <View className="rounded-2xl border border-border-subtle bg-bg-surface p-4 shadow-sm">
          <Text className="text-[10px] font-bold uppercase tracking-[0.18em] text-text-muted">
            Account
          </Text>
          {!supabaseConfigured ? (
            <>
              <Text className="mt-1.5 text-sm leading-5 text-amber-700">
                Cloud sync is not configured. Add EXPO_PUBLIC_SUPABASE_URL and
                EXPO_PUBLIC_SUPABASE_ANON_KEY to your .env file, then restart Metro
                with the -c flag. Your data stays safe on this phone meanwhile.
              </Text>
            </>
          ) : loading ? (
            <View className="items-center py-6">
              <ActivityIndicator size="large" color="#09090b" />
            </View>
          ) : session ? (
            <>
              <View className="mt-2 flex-row items-center gap-3">
                <View className="h-11 w-11 items-center justify-center rounded-full bg-emerald-50 border border-emerald-200">
                  <Text className="text-lg font-bold text-emerald-700">
                    {(session.user.email ?? "U").charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View className="flex-1">
                  <Text className="text-sm font-bold text-text-on-surface" numberOfLines={1}>
                    {session.user.email ?? "Signed in"}
                  </Text>
                  <Text className="text-[11px] text-text-muted">
                    Your inventory syncs to this account
                  </Text>
                </View>
              </View>

              <View className="mt-3 gap-2">
                <Button
                  title={syncing ? "Syncing…" : "Sync now"}
                  onPress={handleSyncNow}
                  loading={syncing}
                />
                <Button title="Sign out" variant="secondary" onPress={handleSignOut} />
              </View>
            </>
          ) : (
            <>
              <Text className="mt-1.5 text-sm leading-5 text-text-muted">
                Sign in with Google to keep your inventory safe and carry it to any
                phone. Everything still works offline without an account.
              </Text>
              <View className="mt-3">
                <Button
                  title={signingIn ? "Opening Google…" : "Sign in with Google"}
                  onPress={handleSignIn}
                  loading={signingIn}
                />
              </View>
              <Text className="mt-2 text-[11px] leading-4 text-text-secondary">
                If sign-in fails, add this redirect URL in Supabase → Authentication
                → URL Configuration → Redirect URLs:
              </Text>
              <Text className="mt-1 font-mono text-[10px] text-text-muted" selectable>
                {oauthRedirectUri}
              </Text>
            </>
          )}
        </View>

        {/* Sync status */}
        {session ? (
          <View className="rounded-2xl border border-border-subtle bg-bg-surface p-4 shadow-sm">
            <Text className="text-[10px] font-bold uppercase tracking-[0.18em] text-text-muted">
              Last sync
            </Text>
            {syncResult && !syncResult.skipped ? (
              <Text className="mt-1 text-sm font-medium text-text-on-surface">
                Pushed {syncResult.pushed} · Pulled {syncResult.pulled}
              </Text>
            ) : (
              <Text className="mt-1 text-sm text-text-muted">
                {syncResult?.skipped
                  ? "Skipped — you were offline or signed out"
                  : "Tap Sync now to back up your inventory"}
              </Text>
            )}
          </View>
        ) : null}

        {/* How sync works */}
        <View className="rounded-2xl border border-border-subtle bg-bg-surface p-4 shadow-sm">
          <Text className="text-[10px] font-bold uppercase tracking-[0.18em] text-text-muted">
            How syncing works
          </Text>
          <View className="mt-2 gap-2">
            <Text className="text-xs leading-5 text-text-muted">
              · Everything is saved on this phone first — the app works fully offline.
            </Text>
            <Text className="text-xs leading-5 text-text-muted">
              · Signed in? Every add, edit, sale, refund and delete is also copied to
              your account.
            </Text>
            <Text className="text-xs leading-5 text-text-muted">
              · New phone: install, sign in, done — your whole ledger comes back.
            </Text>
            <Text className="text-xs leading-5 text-text-muted">
              · Each account only sees its own data. Nobody else can.
            </Text>
          </View>
        </View>

        {error ? (
          <Text className="px-1 text-sm leading-5 text-state-error">{error}</Text>
        ) : null}
      </ScrollView>
    </View>
  );
}
