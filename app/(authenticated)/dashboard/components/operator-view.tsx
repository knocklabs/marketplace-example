import { prisma } from "@/lib/prisma";
import { User } from "@prisma/client";
import OperatorViewModals from "./operator-view-modals";

type OperatorViewProps = {
  user:
    | (User & {
        name: string | null;
        email: string | null;
        image: string | null;
        role: string;
      })
    | null;
};

export default async function OperatorView({ user }: OperatorViewProps) {
  const tours = await prisma.tour.findMany({
    where: { operatorId: user?.id },
    include: {
      tourDates: {
        orderBy: {
          startDate: "asc",
        },
      },
    },
    orderBy: {
      name: "asc",
    },
  });

  return <OperatorViewModals tours={tours} operatorId={user?.id || ""} />;
}
