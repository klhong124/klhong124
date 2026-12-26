import { contactServerCard } from "@/lib/mcp/identity";
import { discoveryPreflight, serveDiscovery } from "@/lib/mcp/http";

export function GET(request: Request) {
  return serveDiscovery(request, contactServerCard(), "application/mcp-server-card+json");
}

export function OPTIONS() {
  return discoveryPreflight();
}
