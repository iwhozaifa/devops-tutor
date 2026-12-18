import { redirect } from "next/navigation";
import { auth } from "./auth";

export interface CurrentUser {
  id: string;
  name?: string | null;
  email?: string | null;
}

/** The signed-in user, or null for visitors. */
export async function currentUser(): Promise<CurrentUser | null> {
  const session = await auth();
  return session?.user?.id ? { id: session.user.id, name: session.user.name, email: session.user.email } : null;
}

/** For pages that need a signed-in user: visitors are sent to the login page. */
export async function requirePageUser(): Promise<CurrentUser> {
  return (await currentUser()) ?? redirect("/login");
}
