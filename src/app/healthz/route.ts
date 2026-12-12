/**
 * Liveness nội bộ cho Docker HEALTHCHECK / K8s probe / nginx. Không qua proxy, không qua gateway guard,
 * không gọi backend (backend chết không được làm container frontend bị restart).
 */
export function GET(): Response {
    return Response.json({ status: "ok" }, { headers: { "cache-control": "no-store" } });
}
