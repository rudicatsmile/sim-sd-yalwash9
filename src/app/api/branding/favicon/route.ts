import { serveBrandingAsset } from "@/lib/config/branding-asset";

export const dynamic = "force-dynamic";

export async function GET() {
  return serveBrandingAsset("favicon");
}
