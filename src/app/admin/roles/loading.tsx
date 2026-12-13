import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function AdminRolesLoading() {
    return (
        <div className="flex flex-col gap-5">
            <div className="flex items-center justify-between">
                <div className="flex flex-col gap-2">
                    <Skeleton className="h-7 w-48" />
                    <Skeleton className="h-4 w-72" />
                </div>
                <Skeleton className="h-9 w-36" />
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
                {Array.from({ length: 3 }).map((_, idx) => (
                    <Card key={idx} className="py-5">
                        <CardHeader className="px-5">
                            <Skeleton className="h-5 w-32" />
                            <Skeleton className="mt-1 h-3 w-48" />
                        </CardHeader>
                        <CardContent className="grid gap-2 px-5 sm:grid-cols-2">
                            {Array.from({ length: 6 }).map((__, pIdx) => (
                                <Skeleton key={pIdx} className="h-9 w-full" />
                            ))}
                        </CardContent>
                    </Card>
                ))}
            </div>
        </div>
    );
}
