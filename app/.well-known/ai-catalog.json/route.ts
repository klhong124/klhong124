import { contactAiCatalog } from "@/lib/mcp/identity";
import { discoveryPreflight, serveDiscovery } from "@/lib/mcp/http";

export function GET(request: Request) {
  return serveDiscovery(request, contactAiCatalog(), "application/ai-catalog+json");
}

export function OPTIONS() {
  return discoveryPreflight();
}
