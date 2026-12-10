import { defineSite } from "@/sites/site-config";

/** Site quiz: trang welcome + health check. */
export const quizSite = defineSite({
  key: "quiz.taytrongbantay.com",
  defaultHosts: ["quiz.taytrongbantay.com", "quiz.localhost"],
  messagesNamespace: "quiz",
});
