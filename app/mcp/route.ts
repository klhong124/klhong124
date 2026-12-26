import { handleContactMcp } from "@/lib/mcp/handler";

export const maxDuration = 30;

export function GET(request: Request) {
  return handleContactMcp(request);
}

export function POST(request: Request) {
  return handleContactMcp(request);
}

export function DELETE(request: Request) {
  return handleContactMcp(request);
}

export function OPTIONS(request: Request) {
  return handleContactMcp(request);
}
