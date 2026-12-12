import { Card, Skeleton } from "antd";

export function HealthStatusSkeleton() {
    return (
        <Card>
            <Skeleton active paragraph={{ rows: 4 }} />
        </Card>
    );
}
