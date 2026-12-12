---
name: scaffold-feature
description: Layout file và mẫu code để thêm một feature mới vào một site của taytrongbantay-frontend (entity với @Field metadata, repository interface + cài đặt, endpoint, token + binding IoC của site, zustand store kiểu create(), Server/Client Component với Serialized, page mỏng). Dùng khi tạo entity, repository, store, component hoặc page mới.
---

# Scaffold một feature

Mỗi site là một mini project `src/sites/<domain>/` (khung ở AGENTS.md §3). Code nằm ở chỗ hẹp nhất: trong
`features/<x>/`; feature thứ hai cần → lên cấp site (`components/`, `hooks/`, `stores/`); site thứ hai cần → chuyển ra
`src/shared/` (cùng khung). ESLint chặn site này import site khác.

Mẫu tham chiếu: **health** của site quiz — `src/sites/quiz.taytrongbantay.com/` (`entities/health-status.entity.ts`,
`repositories/health/`, `constants/endpoints.ts`, `ioc/`, `features/health/`) và route
`src/app/quiz.taytrongbantay.com/health/page.tsx`. Đọc nó trước khi viết feature mới.

## Checklist (ví dụ feature `course` của site quiz, `S = src/sites/quiz.taytrongbantay.com`)

| # | File | Ghi chú |
|---|------|---------|
| 1 | `S/entities/course.entity.ts` | `extends BaseEntity` (`@/lib/mapping/base.entity`), `@Field("snake_key", { type })` |
| 2 | `S/constants/endpoints.ts` | thêm `course: { index: "/courses", detail: (slug: string) => \`/courses/${slug}\` }` |
| 3 | `S/dtos/*.dto.ts` (nếu cần) | body request / response không phải entity (phân trang…) |
| 4 | `S/repositories/course/course.repository.interface.ts` | `ICourseRepository`, trả `Promise<ApiResult<T>>` |
| 5 | `S/repositories/course/course.repository.ts` | `extends BaseRepository implements ICourseRepository` |
| 5b | `S/repositories/course/mock-course.repository.ts` + `course.mock.ts` (chỉ khi backend chưa có endpoint) | `MockCourseRepository implements ICourseRepository`, dữ liệu dạng JSON backend → `EntityMapper` |
| 6 | `S/ioc/tokens.ts` + `S/ioc/module.ts` (+ `S/ioc/data-sources.ts` nếu có mock) | token trong `QUIZ_TOKENS` + bind trong `quizIocModule` (một chỗ cho cả client và server) |
| 7 | `S/features/course/stores/course.store.ts` | `useCourseStore = create(...)` + `courseStoreCreator` để test |
| 8 | `S/features/course/components/*.tsx` | Server section (lấy dữ liệu) + Client panel (UI) |
| 9 | `src/app/quiz.taytrongbantay.com/(main)/courses/page.tsx` | page mỏng + metadata i18n + Suspense; chọn route group: `(main)` (header/footer) hoặc `(play)` (game toàn màn hình) |
| 10 | `S/messages/vi/course.json` + `S/messages/vi/index.ts` | namespace `quiz.course` |
| 11 | `*.test.ts(x)` cạnh từng file | skill `write-tests` |

Entity/endpoint/repository mà site khác cũng cần → chuyển sang `src/shared/entities`, `src/shared/constants/endpoints.ts`,
`src/shared/repositories/<x>/`; token + bind vẫn khai báo trong `ioc/` của từng site dùng nó.

## Mẫu

### Entity
```ts
import { BaseEntity } from "@/lib/mapping/base.entity";
import { Field, Nested } from "@/lib/mapping/field.decorator";
import { dmyDate } from "@/lib/mapping/transformers";

export const CourseStatus = { Draft: "draft", Published: "published" } as const;
export type CourseStatus = (typeof CourseStatus)[keyof typeof CourseStatus];

export class Course extends BaseEntity {
    @Field("id", { type: Number }) id!: number;
    @Field("title", { type: String }) title!: string;
    @Field("status", { type: String }) status!: CourseStatus;
    @Field("start_date", { transformer: dmyDate }) startDate!: Date | null;   // backend trả d/m/Y
    @Field("created_at", { type: Date }) createdAt!: Date | null;             // ISO-8601
    @Nested(() => Lesson, "lessons", { array: true }) lessons!: Lesson[];

    get isPublished(): boolean { return this.status === CourseStatus.Published; }
}
```
Luôn ghi `type` tường minh (an toàn hơn suy luận từ `design:type` với union/nullable).

### Repository
```ts
export class CourseRepository extends BaseRepository implements ICourseRepository {
    getBySlug(slug: string): Promise<ApiResult<Course>> {
        return this.execute(async () => {
            const response = await this.http.request({ url: QuizEndpoints.course.detail(slug) });
            return EntityMapper.toEntity(Course, unwrapEnvelope(response.data));
        });
    }

    create(input: CreateCourseInput): Promise<ApiResult<Course>> {
        return this.execute(async () => {
            const response = await this.http.request({ url: QuizEndpoints.course.index, method: "POST", body: toCreateCourseBody(input) });
            return EntityMapper.toEntity(Course, unwrapEnvelope(response.data));
        });
    }
}
```
Body request: map camelCase → snake_case tại repository (hàm nhỏ hoặc `EntityMapper.toPlain(entity)`), không để component biết key backend.
Danh sách phân trang: tạo DTO trong `S/dtos/` (≥ 2 site: `src/shared/dtos/`) khi backend có format paginate (đọc `PaginationOutput` của backend).

### IoC (`S/ioc/tokens.ts` + `S/ioc/module.ts`)
```ts
// tokens.ts
export const QUIZ_TOKENS = {
    HealthRepository: createToken<IHealthRepository>("quiz.HealthRepository"),
    CourseRepository: createToken<ICourseRepository>("quiz.CourseRepository"),
} as const;

// module.ts
export const quizIocModule: IocModule = (container) => {
    container.bind(QUIZ_TOKENS.CourseRepository, (c) => new CourseRepository(c.resolve(TOKENS.HttpClient)));
};
```

**Backend chưa có endpoint** → thêm `MockCourseRepository` cạnh `CourseRepository` và chọn nguồn ở `data-sources.ts`:
```ts
// S/repositories/course/course.mock.ts — dữ liệu giả đúng dạng JSON backend (snake_case)
export const COURSE_FIXTURES = [{ id: 1, slug: "nhap-mon", title: "Nhập môn", published_at: "2026-12-01T00:00:00Z" }];

// S/repositories/course/mock-course.repository.ts
export class MockCourseRepository implements ICourseRepository {
    constructor(private readonly latencyMs = 0) {}

    async list(): Promise<ApiResult<Course[]>> {
        await simulateLatency(this.latencyMs);
        return ApiResult.success(EntityMapper.toEntityList(Course, COURSE_FIXTURES));
    }
}

// S/ioc/data-sources.ts — đổi "mock" ⇄ "api" một dòng
export const QUIZ_DATA_SOURCES = { course: "mock" } satisfies Record<string, DataSource>;

// S/ioc/module.ts
bindDataSource(container, QUIZ_TOKENS.CourseRepository, QUIZ_DATA_SOURCES.course, {
    api: (c) => new CourseRepository(c.resolve(TOKENS.HttpClient)),
    mock: () => new MockCourseRepository(MOCK_LATENCY_MS),
});
```
Không đặt dữ liệu giả trong component, `features/<x>/lib/` hay `lib/`. Test cả hai cài đặt trong `course.repository.test.ts`.
Client dùng `resolveQuizClient` (`S/ioc/client.ts`), Server Component dùng `resolveQuizServer` (`S/ioc/server.ts`).

### Store (cách shining: `create()`, không Context)
```ts
export interface CourseState { course: Course | null; loading: boolean; error: ApiException | null; refreshed: boolean }
export type CourseStore = CourseState & { reload(slug: string): Promise<void>; reset(): void };
const initialState: CourseState = { course: null, loading: false, error: null, refreshed: false };

/** Tách khỏi `create` để test với repository giả. */
export const courseStoreCreator =
    (getRepository: () => ICourseRepository): StateCreator<CourseStore> =>
    (set) => ({
        ...initialState,
        async reload(slug) {
            set({ loading: true, error: null });
            const result = await getRepository().getBySlug(slug);
            set(result.ok ? { course: result.data, loading: false, refreshed: true } : { error: result.error, loading: false, refreshed: true });
        },
        reset() { set(initialState); },
    });

export const useCourseStore = create<CourseStore>()(
    courseStoreCreator(() => resolveQuizClient(QUIZ_TOKENS.CourseRepository)),
);
```
Quy tắc (AGENTS.md §7): chỉ ghi store trong `useEffect`/event handler; **không nạp dữ liệu SSR vào store**;
`useEffect(() => reset, [reset])` khi rời trang. Chọn nhiều field → `useCourseStore(useShallow((s) => ({ ... })))`.

### Server section → Client panel
```tsx
// course-detail-section.tsx (Server Component)
import "server-only";
export async function CourseDetailSection({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    await connection();
    const result = await resolveQuizServer(QUIZ_TOKENS.CourseRepository).getBySlug(slug);
    return <CourseDetailPanel initialCourse={result.ok ? result.data.serialize() : null}
                                                        initialErrorCode={result.ok ? null : result.error.code} />;
}

// course-detail-panel.tsx — "use client": hiển thị từ props, sau khi tải lại ở client thì theo store
const initial = useMemo(() => (initialCourse ? EntityMapper.deserialize(Course, initialCourse) : null), [initialCourse]);
const course = store.course ?? initial;
const error = store.refreshed ? store.error : initialErrorCode ? new ApiException({ code: initialErrorCode }) : null;
```
Chỉ hiển thị (không thao tác ở client) → Server Component render thẳng, không cần client panel hay store.
Chữ qua `useTranslations("quiz.course")`. Lỗi: `<Alert title={tErrors(error.code)} />` hoặc `useNotifier().apiError(error)`.
Khi có lỗi tải dữ liệu cả khối: `<ErrorState description={tErrors(error.code)} onRetry={() => reload(slug)} />`.

### Page
Đặt trong route group đúng layout (AGENTS.md §15): `app/<domain>/(main)/…` cho trang thường, `(play)/…` cho game.
Khung trang dùng component nền của site, không tự viết header / container / màu:
```tsx
// src/app/quiz.taytrongbantay.com/(main)/courses/[slug]/page.tsx
import { PageContainer } from "@/sites/quiz.taytrongbantay.com/components/page-container";
import { PageSkeleton } from "@/sites/quiz.taytrongbantay.com/components/page-skeleton";
```
```tsx
export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations("quiz.course");
    return { title: t("meta.title") };
}
export default function CoursePage({ params }: PageProps<"/quiz.taytrongbantay.com/courses/[slug]">) {
    return (
        <PageContainer>
            <Suspense fallback={<PageSkeleton />}>
                <CourseDetailSection params={params} />
            </Suspense>
        </PageContainer>
    );
}
```
Trong component: tiêu đề trang bằng `PageHeader` (đúng một h1), trạng thái bằng `EmptyState` / `ErrorState`, link dạng nút bằng
`LinkButton`, màu bằng utility theo token (`text-ink`, `text-muted`, `bg-surface`, `border-line`, `text-brand-strong`) —
không mã hex, không `text-gray-500`. Component nền mới → thêm vào trang `/_ui`.
`params` là Promise: truyền nguyên xuống và await bên trong component nằm dưới `<Suspense>` (cacheComponents).

## Feature chỉ có ở client (form, thao tác)
Bỏ Server section: page render Client panel trực tiếp, store bắt đầu rỗng. Form antd: giá trị form do `Form` của antd quản lý,
trạng thái submit/lỗi nằm trong store; lỗi 422 → `form.setFields(Object.entries(error.fieldErrors).map(([name, errors]) => ({ name, errors })))`.
