"use server";

import { auth } from "@/auth";
import { Knock } from "@knocklabs/node";
import { revalidatePath } from "next/cache";
const knock = new Knock(process.env.KNOCK_SECRET_API_KEY!);

export async function createNewSubscription(tourId: string) {
  "use server";

  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("Must be logged in");
  }

  // Create a subscription in Knock for the currently logged-in user to the tour
  await knock.objects.addSubscriptions("tours", tourId, {
    recipients: [session.user.id],
    properties: {}, // Optional custom properties
  });

  revalidatePath(`/tours/${tourId}`);
}

export async function checkSubscription(tourId: string): Promise<boolean> {
  "use server";

  const session = await auth();
  if (!session?.user?.id) {
    return false;
  }

  // Check subscription for the currently logged-in user
  const subscriptions = await knock.users.getSubscriptions(session.user.id, {
    objects: [{ collection: "tours", id: tourId }],
  });

  return subscriptions.entries.length > 0;
}

export async function removeSubscription(tourId: string) {
  "use server";

  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("Must be logged in");
  }

  // Remove the subscription in Knock for the currently logged-in user from the tour
  await knock.objects.deleteSubscriptions("tours", tourId, {
    recipients: [session.user.id],
  });

  revalidatePath(`/tours/${tourId}`);
}
