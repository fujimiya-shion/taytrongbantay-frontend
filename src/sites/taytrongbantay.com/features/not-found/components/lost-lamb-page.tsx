"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { type ReactNode, useEffect } from "react";

import { useSceneMode } from "../hooks/use-scene-mode";
import { lambFontVariables } from "../lib/fonts";
import { SKY_THEME_COLOR } from "../lib/scene-layout";
import { tock } from "../lib/tock";
import { LostLambScene } from "./lost-lamb-scene";
import styles from "./lost-lamb.module.css";

/**
 * Trang 404 "chú chiên lạc đường" (TeenBible). Bầu trời đổi theo giờ thật của người xem.
 * Mỗi câu có dòng phụ ngôn ngữ thứ hai, đánh dấu bằng thẻ `<alt>` trong message (namespace `notFound`).
 */
export function LostLambPage() {
    const t = useTranslations("taytrongbantay.notFound");
    const router = useRouter();
    const { sky, still } = useSceneMode();
    const altLang = t("altLang");

    useEffect(() => {
        let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
        if (!meta) {
            meta = document.createElement("meta");
            meta.name = "theme-color";
            document.head.append(meta);
        }
        meta.content = SKY_THEME_COLOR[sky];
    }, [sky]);

    const alt = (chunks: ReactNode) => (
        <span className={styles.alt} lang={altLang}>
            {chunks}
        </span>
    );
    const altInline = (chunks: ReactNode) => (
        <span className={styles.altInline} lang={altLang}>
            {chunks}
        </span>
    );
    const altSmall = (chunks: ReactNode) => <small lang={altLang}>{chunks}</small>;

    const goBack = () => {
        tock(480);
        if (window.history.length > 1) router.back();
        else router.push("/");
    };

    return (
        <div className={`${styles.root} ${lambFontVariables}`} data-sky={sky} data-still={still}>
            <LostLambScene />

            <div className={styles.ground}>
                <main className={styles.card}>
                    <p className={styles.eyebrow}>{t.rich("eyebrow", { b: (chunks) => <b>{chunks}</b>, alt: altInline })}</p>
                    <h1 className={styles.heading}>{t.rich("heading", { alt })}</h1>
                    <p className={styles.body}>{t.rich("body", { alt })}</p>
                    <div className={styles.verse}>
                        <p>{t("verse.text")}</p>
                        <p className={styles.verseAlt} lang={altLang}>
                            {t("verse.altText")}
                        </p>
                        <cite>{t.rich("verse.reference", { alt: altInline })}</cite>
                    </div>
                    <Link className={styles.btn} href="/" onPointerDown={() => tock(440)}>
                        {t.rich("home", { alt: altSmall })}
                    </Link>
                    <button className={styles.quiet} type="button" onClick={goBack}>
                        {t.rich("back", { alt: altInline })}
                    </button>
                </main>
                <p className={styles.brand}>{t("brand")}</p>
            </div>
        </div>
    );
}
