import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function AdminCatalogLoading() {
    return (
        <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-col gap-2">
                    <Skeleton className="h-7 w-56" />
                    <Skeleton className="h-4 w-80" />
                </div>
                <div className="flex gap-2">
                    <Skeleton className="h-8 w-24 rounded-lg" />
                    <Skeleton className="h-8 w-24 rounded-lg" />
                    <Skeleton className="h-8 w-24 rounded-lg" />
                </div>
            </div>

            <div className="flex gap-2">
                <Skeleton className="h-9 w-36 rounded-lg" />
                <Skeleton className="h-9 w-32 rounded-lg" />
                <Skeleton className="h-9 w-36 rounded-lg" />
            </div>

            <Card className="py-4">
                <CardHeader className="flex flex-row items-center justify-between gap-3 px-4">
                    <Skeleton className="h-9 w-72 rounded-lg" />
                    <Skeleton className="h-9 w-36 rounded-lg" />
                </CardHeader>
                <CardContent className="flex flex-col gap-3 px-4">
                    {Array.from({ length: 6 }).map((_, idx) => (
                        <Skeleton key={idx} className="h-14 w-full rounded-lg" />
                    ))}
                </CardContent>
            </Card>
        </div>
    );
}
