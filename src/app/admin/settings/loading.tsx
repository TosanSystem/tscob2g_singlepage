import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function AdminSettingsLoading() {
    return (
        <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
                <Skeleton className="h-7 w-48" />
                <Skeleton className="h-4 w-64" />
            </div>

            <Card className="py-5">
                <CardHeader className="px-5">
                    <Skeleton className="h-5 w-44" />
                    <Skeleton className="mt-1 h-3 w-64" />
                </CardHeader>
                <CardContent className="grid gap-4 px-5 sm:grid-cols-2">
                    {Array.from({ length: 6 }).map((_, idx) => (
                        <Skeleton key={idx} className="h-24 rounded-xl" />
                    ))}
                </CardContent>
            </Card>
        </div>
    );
}
