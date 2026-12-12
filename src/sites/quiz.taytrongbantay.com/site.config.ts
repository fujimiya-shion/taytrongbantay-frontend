import { defineSite } from "@/sites/site-config";

/** Site quiz: trang game quiz (trang chủ vào phòng, tài khoản, game, phòng chơi). */
export const quizSite = defineSite({
    key: "quiz.taytrongbantay.com",
    defaultHosts: ["quiz.taytrongbantay.com", "quiz.localhost"],
    messagesNamespace: "quiz",
});
