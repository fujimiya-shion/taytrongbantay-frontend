import sharedMessages from "@/shared/messages/vi";
import quizMessages from "@/sites/quiz.taytrongbantay.com/messages/vi";
import { quizSite } from "@/sites/quiz.taytrongbantay.com/site.config";
import mainMessages from "@/sites/taytrongbantay.com/messages/vi";
import { mainSite } from "@/sites/taytrongbantay.com/site.config";

/**
 * Bộ message tiếng Việt đầy đủ: message dùng chung + message của từng site gắn dưới namespace gốc của site
 * (để các site không đè key nhau). Thêm site: import `messages/vi` + `site.config` của site và khai báo ở đây
 * (namespace lấy từ `messagesNamespace` trong site.config).
 */
const messages = {
    ...sharedMessages,
    [mainSite.messagesNamespace]: mainMessages,
    [quizSite.messagesNamespace]: quizMessages,
};

export default messages;
