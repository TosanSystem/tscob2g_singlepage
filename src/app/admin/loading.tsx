import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function AdminDashboardLoading() {
    return (
        <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between">
                <div className="flex flex-col gap-2">
                    <Skeleton className="h-7 w-40" />
                    <Skeleton className="h-4 w-64" />
                </div>
                <Skeleton className="h-6 w-32 rounded-full" />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {Array.from({ length: 4 }).map((_, idx) => (
                    <Card key={idx} className="py-4">
                        <CardContent className="flex items-start justify-between gap-3 px-4">
                            <div className="flex flex-1 flex-col gap-2">
                                <Skeleton className="h-4 w-24" />
                                <Skeleton className="h-8 w-16" />
                                <Skeleton className="h-3 w-36" />
                            </div>
                            <Skeleton className="size-10 rounded-xl" />
                        </CardContent>
                    </Card>
                ))}
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <Card className="py-5">
                    <CardHeader className="px-5">
                        <Skeleton className="h-5 w-36" />
                        <Skeleton className="mt-1 h-3 w-52" />
                    </CardHeader>
                    <CardContent className="flex items-center justify-between gap-6 px-5">
                        <Skeleton className="size-44 rounded-full" />
                        <div className="flex flex-1 flex-col gap-3">
                            {Array.from({ length: 5 }).map((_, idx) => (
                                <Skeleton key={idx} className="h-4 w-full" />
                            ))}
                        </div>
                    </CardContent>
                </Card>

                <Card className="py-5">
                    <CardHeader className="px-5">
                        <Skeleton className="h-5 w-36" />
                        <Skeleton className="mt-1 h-3 w-48" />
                    </CardHeader>
                    <CardContent className="flex flex-col gap-2.5 px-5">
                        {Array.from({ length: 5 }).map((_, idx) => (
                            <Skeleton key={idx} className="h-14 w-full rounded-xl" />
                        ))}
                    </CardContent>
                </Card>
            </div>

            <Card className="py-5">
                <CardHeader className="px-5">
                    <Skeleton className="h-5 w-44" />
                </CardHeader>
                <CardContent className="flex flex-col gap-3 px-5">
                    {Array.from({ length: 4 }).map((_, idx) => (
                        <Skeleton key={idx} className="h-11 w-full" />
                    ))}
                </CardContent>
            </Card>
        </div>
    );
}
