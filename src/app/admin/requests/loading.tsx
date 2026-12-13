import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function AdminRequestsLoading() {
    return (
        <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
                <Skeleton className="h-7 w-44" />
                <Skeleton className="h-4 w-64" />
            </div>

            <Card size="sm" className="py-4">
                <CardContent className="flex flex-wrap items-center justify-between gap-3 px-4">
                    <Skeleton className="h-9 w-full max-w-md" />
                    <div className="flex gap-2">
                        <Skeleton className="h-9 w-32" />
                        <Skeleton className="h-9 w-28" />
                    </div>
                </CardContent>
            </Card>

            <Card className="py-4">
                <CardContent className="flex flex-col gap-3 px-4">
                    <Skeleton className="h-9 w-full" />
                    {Array.from({ length: 7 }).map((_, idx) => (
                        <Skeleton key={idx} className="h-12 w-full" />
                    ))}
                </CardContent>
            </Card>
        </div>
    );
}
