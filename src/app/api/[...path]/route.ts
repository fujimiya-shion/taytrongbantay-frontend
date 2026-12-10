import type { NextRequest } from "next/server";

import { handleGatewayRequest } from "@/server/backend/gateway";

/** Gateway dùng chung cho mọi site. Logic nằm ở server/backend/gateway.ts. */
export const GET = (request: NextRequest) => handleGatewayRequest(request);
export const POST = (request: NextRequest) => handleGatewayRequest(request);
export const PUT = (request: NextRequest) => handleGatewayRequest(request);
export const PATCH = (request: NextRequest) => handleGatewayRequest(request);
export const DELETE = (request: NextRequest) => handleGatewayRequest(request);
