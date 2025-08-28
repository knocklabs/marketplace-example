/* eslint-disable @next/next/no-img-element */

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import TravelerView from "./components/traveler-view";
import OperatorView from "./components/operator-view";

export default async function DashboardPage() {
  const session = await auth();

  const user = await prisma.user.findUnique({
    where: { id: session?.user?.id },
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      role: true,
    },
  });

  const userRole = user?.role || "traveler";

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">Your Dashboard</h1>

      {userRole === "TRAVELER" ? (
        <TravelerView user={user} />
      ) : userRole === "OPERATOR" ? (
        <OperatorView user={user} />
      ) : (
        <div>Unknown role</div>
      )}
    </div>
  );
}
