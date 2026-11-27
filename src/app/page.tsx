import { redirect } from "next/navigation";
import { getSessionUserFromCookies, ROLE_HOME_PATH } from "@/lib/rbac/guard";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getSessionUserFromCookies();
  if (!user) {
    redirect("/login");
  }
  redirect(ROLE_HOME_PATH[user.peran]);
}
