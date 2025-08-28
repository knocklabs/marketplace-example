"use server";

import { auth } from "@/auth";
import { knock } from "@/lib/knock";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const CreateTourDateSchema = z.object({
  tourId: z.string().min(1, "Tour ID is required"),
  startDate: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: "Invalid start date",
  }),
  endDate: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: "Invalid end date",
  }),
  price: z.number().positive({ message: "Price must be a positive number" }),
  availableSeats: z
    .number()
    .int()
    .positive({ message: "Available seats must be a positive integer" }),
});

type CreateTourDateInput = z.infer<typeof CreateTourDateSchema>;

export async function createNewTourDate(data: CreateTourDateInput) {
  // 1. Authentication and Authorization
  const session = await auth();
  if (!session?.user) {
    return { success: false, error: "Unauthorized" };
  }
  if (session.user.role !== "OPERATOR" && session.user.role !== "ADMIN") {
    return { success: false, error: "Forbidden" };
  }

  // 2. Input Validation
  const validatedFields = CreateTourDateSchema.safeParse(data);
  if (!validatedFields.success) {
    return {
      success: false,
      error: "Invalid input: " + validatedFields.error.errors[0].message,
    };
  }

  const { tourId, startDate, endDate, price, availableSeats } =
    validatedFields.data;

  try {
    // Note: An additional check could be added here to ensure an OPERATOR
    // can only add dates to their OWN tours. For now, we are matching the
    // original implicit trust of the client-side.
    const tourDate = await prisma.tourDate.create({
      data: {
        tourId: tourId,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        price: price,
        availableSeats: availableSeats,
      },
    });

    await knock.workflows.trigger("tour-dates-added", {
      recipients: [{ id: tourId, collection: "tours" }],
      data: {
        tourId: tourId,
      },
    });

    revalidatePath("/dashboard");
    return { success: true, data: tourDate };
  } catch (error) {
    console.error("Failed to create tour date:", error);
    return { success: false, error: "Failed to create tour date" };
  }
}
