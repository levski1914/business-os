import { SignIn } from "@clerk/nextjs";

export default function AcceptInvitationPage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-md">
        <h1 className="mb-4 text-2xl font-bold">Accept invitation</h1>
        <p className="mb-6 text-sm text-muted-foreground">
          Sign in or create your account to accept the organization invitation.
        </p>
        <SignIn />
      </div>
    </main>
  );
}
