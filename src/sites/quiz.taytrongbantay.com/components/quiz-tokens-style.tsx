import { quizCssVariables } from "@/sites/quiz.taytrongbantay.com/providers/design-tokens";
import { quizDisplayFont, quizFont } from "@/sites/quiz.taytrongbantay.com/providers/fonts";

const css = `:root{${Object.entries({ ...quizCssVariables, "--ttbt-font-sans": quizFont.style.fontFamily, "--ttbt-font-display": quizDisplayFont.style.fontFamily })
    .map(([name, value]) => `${name}:${value}`)
    .join(";")}}
a:focus-visible,button:focus-visible,[role="button"]:focus-visible,summary:focus-visible{outline:3px solid var(--ttbt-color-secondary);outline-offset:3px}
.ant-btn:not(:disabled):active{transform:translate(2px,3px);box-shadow:none!important}`;

/**
 * Gắn design tokens + font của site quiz vào `:root` (React 19 tự đưa thẻ `<style>` lên `<head>`).
 * Đặt ở `:root` thay vì một thẻ bọc để cả portal của antd (modal, message, dropdown) cũng nhận token.
 * Kèm focus ring rõ cho link / nút khi dùng bàn phím, và hiệu ứng "nhấn xuống" cho nút antd (mất bóng cứng khi bấm).
 * Dùng ở layout của site và ở trang 404 (404 render ngoài layout site).
 */
export function QuizTokensStyle() {
    return (
        <style href="ttbt-quiz-tokens" precedence="default">
            {css}
        </style>
    );
}
