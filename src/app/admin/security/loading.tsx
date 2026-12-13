import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function AdminSecurityLoading() {
    return (
        <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-col gap-2">
                    <Skeleton className="h-7 w-60" />
                    <Skeleton className="h-4 w-80" />
                </div>
                <div className="flex gap-2">
                    <Skeleton className="h-9 w-28 rounded-lg" />
                    <Skeleton className="h-9 w-36 rounded-lg" />
                </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {Array.from({ length: 4 }).map((_, idx) => (
                    <Card key={idx} className="py-4">
                        <CardContent className="flex flex-col gap-2 px-4">
                            <Skeleton className="h-4 w-28" />
                            <Skeleton className="h-7 w-16" />
                        </CardContent>
                    </Card>
                ))}
            </div>

            <Card className="py-4">
                <CardHeader className="px-4">
                    <Skeleton className="h-9 w-full rounded-lg" />
                </CardHeader>
                <CardContent className="flex flex-col gap-3 px-4">
                    {Array.from({ length: 6 }).map((_, idx) => (
                        <Skeleton key={idx} className="h-12 w-full rounded-lg" />
                    ))}
                </CardContent>
            </Card>
        </div>
    );
}
