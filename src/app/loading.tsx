import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function HomeLoading() {
    return (
        <main className="mx-auto flex min-h-screen w-full max-w-5xl items-center justify-center px-4 py-10">
            <Card className="w-full py-8 sm:py-12">
                <CardContent className="grid items-center gap-8 px-6 sm:px-10 md:grid-cols-[1.15fr_0.85fr]">
                    <div className="flex flex-col gap-4">
                        <Skeleton className="h-7 w-24" />
                        <Skeleton className="h-6 w-36 rounded-full" />
                        <Skeleton className="h-10 w-3/4" />
                        <Skeleton className="h-4 w-full max-w-md" />
                        <div className="mt-2 grid gap-3 sm:grid-cols-3">
                            <Skeleton className="h-16 rounded-xl" />
                            <Skeleton className="h-16 rounded-xl" />
                            <Skeleton className="h-16 rounded-xl" />
                        </div>
                        <Skeleton className="mt-3 h-11 w-full max-w-xs rounded-lg" />
                    </div>
                    <Skeleton className="mx-auto aspect-square w-full max-w-72 rounded-2xl" />
                </CardContent>
            </Card>
        </main>
    );
}
