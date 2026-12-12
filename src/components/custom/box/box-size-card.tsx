import { Card, CardContent } from "@/components/ui/card";
import { BoxSizeCardProps } from "@/types/components/box";

const BoxSizeCard = ({
    id,
    size,
    compatibleFor,
    imageUrl,
}: BoxSizeCardProps) => {
    const renderSizedBox = (size: BoxSizeCardProps["size"]) => {
        const sizeMap = {
            small: "S",
            medium: "M",
            large: "L",
        } as const;

        return sizeMap[size] ?? "S";
    };

    const renderSizeText = (size: BoxSizeCardProps["size"]) => {
        const sizeTextMap = {
            small: "کوچک",
            medium: "متوسط",
            large: "بزرگ",
        };

        return sizeTextMap[size] ?? "کوچک";
    };

    return (
        <Card className="w-full max-w-64">
            <CardContent>
                <div className="flex flex-col items-center justify-center align-middle">
                    <div className="flex flex-row">
                        <div className="flex flex-1  flex-col items-start justify-center align-middle">
                            <div>
                                <h3>{renderSizedBox(size)}</h3>
                                <p>{renderSizeText(size)}</p>
                            </div>
                            <div>
                                <p className="text-sm text-muted-foreground">
                                    {compatibleFor}
                                </p>
                            </div>
                        </div>
                        <div className="flex flex-1 ">image</div>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
};

export default BoxSizeCard;
