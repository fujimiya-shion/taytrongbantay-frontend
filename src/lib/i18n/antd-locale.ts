import type { Locale as AntdLocale } from "antd/es/locale";
import viVN from "antd/locale/vi_VN";

import type { AppLocale } from "./config";

/** Locale của antd (DatePicker, Pagination, Empty...) theo ngôn ngữ app. */
export const ANTD_LOCALES: Record<AppLocale, AntdLocale> = {
    vi: viVN,
};
