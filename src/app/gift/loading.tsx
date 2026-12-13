import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function GiftLoading() {
    return (
        <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-3 py-6 sm:px-6">
            <Card className="py-6 sm:py-8">
                <CardHeader className="items-center px-6">
                    <Skeleton className="h-6 w-56" />
                    <Skeleton className="mt-2 h-4 w-72" />
                </CardHeader>
                <CardContent className="grid gap-4 px-6 md:grid-cols-3">
                    <Skeleton className="h-40 rounded-xl" />
                    <Skeleton className="h-40 rounded-xl" />
                    <Skeleton className="h-40 rounded-xl" />
                </CardContent>
            </Card>

            <Card className="py-6 sm:py-8">
                <CardHeader className="items-center px-6">
                    <Skeleton className="h-6 w-64" />
                    <Skeleton className="mt-2 h-4 w-80" />
                </CardHeader>
                <CardContent className="grid gap-6 px-6 lg:grid-cols-[185px_minmax(0,1fr)_250px]">
                    <div className="flex flex-col gap-2">
                        {Array.from({ length: 6 }).map((_, idx) => (
                            <Skeleton key={idx} className="h-9 w-full" />
                        ))}
                    </div>
                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                        {Array.from({ length: 6 }).map((_, idx) => (
                            <Skeleton key={idx} className="h-44 rounded-xl" />
                        ))}
                    </div>
                    <Skeleton className="h-80 rounded-xl" />
                </CardContent>
            </Card>
        </main>
    );
}
