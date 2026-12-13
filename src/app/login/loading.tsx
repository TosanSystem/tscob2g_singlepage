import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function LoginLoading() {
    return (
        <main className="mx-auto flex min-h-screen w-full max-w-md items-center justify-center px-4 py-10">
            <Card className="w-full py-8">
                <CardHeader className="items-center px-6">
                    <Skeleton className="h-8 w-24" />
                    <Skeleton className="mt-2 h-5 w-40 rounded-full" />
                    <Skeleton className="mt-2 h-6 w-44" />
                </CardHeader>
                <CardContent className="flex flex-col gap-4 px-6">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="mt-2 h-10 w-full" />
                </CardContent>
            </Card>
        </main>
    );
}
