import { defineSite } from "@/sites/site-config";

/** Site chính. Hiện chưa có trang: mọi URL trả 404 "chú chiên lạc đường". */
export const mainSite = defineSite({
    key: "taytrongbantay.com",
    defaultHosts: ["taytrongbantay.com", "taytrongbantay.localhost"],
    messagesNamespace: "taytrongbantay",
});
