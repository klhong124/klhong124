import { contactRegistryManifest } from "@/lib/mcp/identity";
import { discoveryPreflight, serveDiscovery } from "@/lib/mcp/http";

export function GET(request: Request) {
  return serveDiscovery(request, contactRegistryManifest(), "application/json");
}

export function OPTIONS() {
  return discoveryPreflight();
}
