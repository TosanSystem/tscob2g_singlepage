import { Card, CardContent } from "@/components/ui/card";

const GiftPage = () => {
    return (
        <section className="flex flex-col items-center justify-center gap-4 mx-auto container py-8">
            <Card className="w-full">
                <CardContent>
                    <div className="text-center">
                        <h1 className="text-2xl font-semibold text-foreground">
                           1 . اندازه جعبه خود را انتخاب کنید
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            هر جعبه ظرفیت مشخصی دارد
                        </p>
                    </div>

                    <div className="">
                        
                    </div>
                </CardContent>
            </Card>
        </section>
    );
};

export default GiftPage;
